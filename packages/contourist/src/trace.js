import { applyChaos } from "./chaos.js"
import { deformField } from "./deform.js"
import { distanceField } from "./distance.js"
import { makeGrid } from "./grid.js"
import { hatchStrokes } from "./hatching.js"
import { lineFrom } from "./line.js"
import { resolveOptions } from "./options.js"
import { buildRings, buildWaves, ringStrokes } from "./rings.js"
import { coverageOf } from "./shapes.js"
import { seamLines, skeletonLines } from "./skeleton.js"
import { spiralStrokes } from "./spiral.js"
import { drawingSVG } from "./svg.js"
import { trimStrokes } from "./trim.js"
import { openPage, waveField } from "./wave.js"

/**
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {import("./index.js").TraceOptions} TraceOptions
 * @typedef {import("./index.js").Drawing} Drawing
 * @typedef {import("./index.js").Tracer} Tracer
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./distance.js").Field} Field
 * @typedef {import("./wave.js").Wave} Wave
 * @typedef {import("./rings.js").Stroke} Stroke
 * @typedef {import("./options.js").Settings} Settings
 */

/**
 * Remembers a function's last result until its key changes.
 * @template {(...args: any[]) => any} F
 * @param {F} fn
 * @returns {(key: unknown[], ...args: Parameters<F>) => ReturnType<F>}
 */
const memo = (fn) => {
  /** @type {unknown[] | null} */
  let last = null
  /** @type {any} */
  let result
  return (key, ...args) => {
    const same = last?.length === key.length && key.every((v, i) => Object.is(v, last?.[i]))
    if (!same) {
      result = fn(...args)
      last = key
    }
    return result
  }
}

/** @type {(shape: Shape, obstacle: Shape | null, grid: Grid) => {field: Field, blocked: Float32Array | null}} */
const measureShape = (shape, obstacle, grid) => {
  const { cols, rows } = grid
  const coverage = coverageOf("shape", shape, grid).slice()
  const blocked = obstacle ? coverageOf("obstacle", obstacle, grid) : null
  for (let i = 0; i < coverage.length; i++) {
    const x = i % cols
    const y = (i - x) / cols
    // Outlines have to close, so a shape that runs off the page is cut at its edge.
    if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) coverage[i] = 0
    else if (blocked) coverage[i] *= 1 - blocked[i]
  }
  return { field: distanceField(coverage, grid), blocked }
}

/**
 * Keeps a wave's walls, but closes off one side of the shape's outline.
 * @type {(side: 1 | -1, walls: Float32Array, field: Field) => Float32Array}
 */
const wallsOn = (side, walls, { values }) => walls.map((wall, i) => Math.min(wall, side * values[i]))

/** @type {(points: import("./grid.js").Point[], order: number, side: Stroke["side"]) => Stroke} */
const skeletonStroke = (points, order, side) => ({
  kind: "skeleton",
  side,
  step: null,
  distance: null,
  depth: 1,
  gap: null,
  span: [0, 0],
  order,
  closed: false,
  points,
})

/** @type {(field: Field, wave: Wave | null, deformed: import("./deform.js").Depths, grid: Grid, settings: Settings) => Stroke[]} */
const buildStrokes = (field, wave, deformed, grid, settings) => {
  const { draw, outside, sides } = settings
  const draws = (/** @type {string} */ kind) => draw.some((k) => k === kind)
  const crosses = Boolean(sides && !sides.stopAtWalls)
  const side = crosses && !outside ? "both" : "inside"

  const walls = wave ? (outside ? wallsOn(1, wave.walls, field) : wave.walls) : field.values
  const rings = wave
    ? buildWaves(deformed, wave.sources, walls, grid, settings)
    : buildRings(deformed, grid, settings)

  // Lists of strokes, flattened at the end. Spreading a long one into push() overflows the stack.
  /** @type {Stroke[][]} */
  const loose = []
  let last = rings[rings.length - 1]?.distance ?? 0
  if (outside && wave) {
    const terms = { ...settings, ...outside }
    const beyond = wallsOn(-1, wave.walls, field)
    // The chosen sides belong to the inside.
    const others = buildWaves(deformed, [], beyond, grid, terms)
    // One clock for both, so inside and outside lines agree where they meet.
    last = Math.max(last, others[others.length - 1]?.distance ?? 0)
    if (outside.draw.includes("hatching"))
      loose.push(hatchStrokes(deformed.values, beyond, grid, others, terms, "outside"))
    if (outside.draw.includes("rings"))
      loose.push(ringStrokes(others, grid, settings, { kind: "rings", side: "outside" }))
  }
  if (draws("hatching"))
    loose.push(hatchStrokes(deformed.values, walls, grid, rings, settings, side))
  if (draws("rings")) loose.push(ringStrokes(rings, grid, settings, { kind: "rings", side }))
  if (draws("spiral")) loose.push(spiralStrokes(rings, grid, settings))

  /** @type {Stroke[][]} */
  const firm = []
  if (draws("outline")) {
    const outline = buildRings(field, grid, { ...settings, maxSteps: 1 })
    firm.push(ringStrokes(outline, grid, settings, { kind: "outline", side: "inside" }))
  }
  if (draws("skeleton") && field.max) {
    const lines = wave
      ? wave.max
        ? seamLines(wave, deformed.values, grid, settings)
        : []
      : skeletonLines(field, deformed.values, grid, settings)
    firm.push(lines.map((points, i) => skeletonStroke(points, i, crosses ? "both" : "inside")))
  }
  const clock = Math.max(last, Number.EPSILON)
  return [...applyChaos(trimStrokes(loose.flat(), clock, settings), clock, settings), ...firm.flat()]
}

/**
 * Parts of the same line share a source number.
 * @type {(strokes: Stroke[]) => import("./line.js").Line[]}
 */
const linesFrom = (strokes) => {
  /** @type {Map<unknown, number>} */
  const sources = new Map()
  return strokes
    .filter(({ points }) => points.length > 1)
    .map((stroke) => {
      const key = stroke.whole ?? stroke
      const source = sources.get(key) ?? sources.size
      sources.set(key, source)
      return lineFrom(stroke, source)
    })
}

/**
 * Makes a tracer, which works like {@link trace} but remembers the slow parts between
 * calls. Use one for sliders and animation, where most of the options stay the same. Keep
 * the same shape object between calls too, as a new one is always measured again.
 * @returns {Tracer}
 */
const createTracer = () => {
  const getShape = memo(measureShape)
  const getOpenPage = memo(openPage)
  const getWave = memo(waveField)
  const getDeformed = memo(deformField)

  return {
    trace: (shape, options) => {
      const settings = resolveOptions(options)
      const { width, height, resolution, obstacle, sides, smooth, noise, seed } = settings
      const grid = makeGrid(width, height, resolution)
      const page = [width, height, resolution]

      const { field, blocked } = getShape([shape, obstacle, ...page], shape, obstacle, grid)
      const open = sides && !sides.stopAtWalls ? getOpenPage([obstacle, ...page], grid, blocked) : null
      const wave = sides
        ? getWave(
            [field, open, sides.facing, sides.spread, sides.obstacle],
            field, grid, blocked, open, sides
          )
        : null
      const base = wave ?? field
      const deformed = getDeformed(
        [base, smooth, noise.strength, noise.size, seed],
        base, grid, settings
      )
      const lines = linesFrom(buildStrokes(field, wave, deformed, grid, settings))
      return { lines, width, height, toSVG: (style) => drawingSVG(lines, width, height, style) }
    },
  }
}

/**
 * Draws lines from a shape. By default they're rings that step inward from its outline.
 * @param {Shape} shape From {@link fromPolygons}, {@link fromImageData} or {@link fromCoverage}.
 * @param {TraceOptions} options The page, and what to draw.
 * @returns {Drawing}
 */
const trace = (shape, options) => createTracer().trace(shape, options)

export { createTracer, trace }
