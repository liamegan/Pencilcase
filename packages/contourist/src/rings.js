import { simplifyLine, simplifyLoop } from "@liamegan1/shared"
import { contour, contourWithin, makeTiles } from "./contour.js"
import { toPage } from "./grid.js"
import { makeTwist } from "./twist.js"

/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./deform.js").Depths} Depths
 * @typedef {import("./options.js").Steps} Steps
 * @typedef {Object} Ring Every line at one step.
 * @property {number} index Counts steps from the outline.
 * @property {number} distance Page units from the outline.
 * @property {number} gap Distance on to the next step.
 * @property {Point[][]} loops Neither twisted nor simplified, so other kinds of line can be built from them.
 * @property {boolean} open Whether `loops` are open lines. Closed ones among them repeat their first point.
 */

/**
 * A line on its way to being drawn.
 * @typedef {Object} Stroke
 * @property {import("./index.js").LineKind} kind
 * @property {import("./index.js").Side} side
 * @property {number | null} step
 * @property {number | null} distance
 * @property {number} depth
 * @property {number | null} gap
 * @property {[number, number]} span Distance from the outline at its start and end.
 * @property {number} order Which line of its step it is.
 * @property {boolean} closed Whether the last point joins the first, which isn't repeated.
 * @property {Point[]} points
 * @property {{points: Point[], closed: boolean}} [whole] The line this is a part of.
 * @property {number} [start] How far along `whole` it starts.
 * @property {(whole: Point[]) => Point[]} [finish] Still to be done to `whole`, to match `points`.
 */

// Loops smaller than this many square samples are noise where rings vanish.
const MIN_LOOP_AREA = 0.5
// Shortest wave to draw, in samples.
const MIN_LINE = 2

/**
 * Contours a field inward, one ring per step.
 * @param {Depths} field
 * @param {Grid} grid
 * @param {Steps} steps
 * @returns {Ring[]} Outermost first.
 */
const buildRings = ({ values, max }, grid, { spacing, growth, maxSteps }) => {
  const tiles = makeTiles(values, grid)
  const rings = []
  let distance = 0
  let gap = spacing
  for (let index = 0; index < maxSteps && distance / grid.cell < max; index++) {
    const loops = contour(values, grid, distance / grid.cell, MIN_LOOP_AREA, tiles)
    if (loops.length) {
      rings.push({ index, distance, gap, loops: loops.map((l) => toPage(l, grid)), open: false })
    }
    distance += gap
    gap *= growth
  }
  return rings
}

/**
 * Contours a wave outward from the sides that sent it. The first step is those sides.
 * @param {Depths} wave
 * @param {Point[][]} sources Empty to leave the sides out.
 * @param {Float32Array} walls
 * @param {Grid} grid
 * @param {Steps} steps
 * @returns {Ring[]}
 */
const buildWaves = ({ values, max }, sources, walls, grid, { spacing, growth, maxSteps }) => {
  const tiles = makeTiles(values, grid)
  const rings = []
  let distance = 0
  let gap = spacing
  for (let index = 0; index < maxSteps && distance / grid.cell < max; index++) {
    const loops = index
      ? contourWithin(values, walls, grid, distance / grid.cell, MIN_LINE, tiles)
      : sources
    if (loops.length) {
      rings.push({ index, distance, gap, loops: loops.map((l) => toPage(l, grid)), open: true })
    }
    distance += gap
    gap *= growth
  }
  return rings
}

/** @type {(rings: Ring[]) => number} */
const deepestOf = (rings) => rings[rings.length - 1]?.distance || 1

/**
 * The rings themselves.
 * @param {Ring[]} rings
 * @param {Grid} grid
 * @param {{twist: number, tolerance: number}} settings
 * @param {{kind: Stroke["kind"], side: Stroke["side"]}} labels
 * @returns {Stroke[]}
 */
const ringStrokes = (rings, grid, { twist, tolerance }, labels) => {
  const turn = makeTwist(twist, grid)
  const deepest = deepestOf(rings)
  return rings.flatMap(({ index, distance, gap, loops, open }) =>
    loops.map((loop, order) => ({
      ...labels,
      step: index,
      distance,
      depth: distance / deepest,
      gap,
      span: /** @type {[number, number]} */ ([distance, distance]),
      order,
      closed: !open,
      points: (open ? simplifyLine : simplifyLoop)(loop.map((p) => turn(p, index)), tolerance),
    }))
  )
}

export { buildRings, buildWaves, deepestOf, ringStrokes }
