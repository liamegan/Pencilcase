import { checkNotNegative, checkNumber, checkPositive, fill, isPoint } from "@liamegan1/shared"
import { cutLine } from "./clip.js"
import { Edges } from "./edges.js"
import { readShape } from "./lines.js"

/**
 * @typedef {import("./index.js").HatchOptions} HatchOptions
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {import("./lines.js").Loop} Loop
 */

// Longest stroke that can connect two lines, as a multiple of the spacing.
const MAX_CONNECT = 2

/** @type {(loops: Loop[]) => {x0: number, y0: number, x1: number, y1: number}} */
const boundsOf = (loops) => {
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  for (const [x, y] of loops.flat()) {
    box.x0 = Math.min(box.x0, x)
    box.y0 = Math.min(box.y0, y)
    box.x1 = Math.max(box.x1, x)
    box.y1 = Math.max(box.y1, y)
  }
  return box
}

/** @type {(anchor: any, loops: Loop[]) => readonly [number, number]} */
const anchorPoint = (anchor, loops) => {
  if (anchor === "page") return [0, 0]
  if (anchor === "shape") {
    const { x0, y0, x1, y1 } = boundsOf(loops)
    return [(x0 + x1) / 2, (y0 + y1) / 2]
  }
  if (!isPoint(anchor))
    throw new TypeError(`anchor must be "page", "shape" or a point, as [x, y].`)
  return anchor
}

/**
 * Runs each row's lines on from the row before, wherever the stroke between them is short
 * and stays inside the shape.
 * @type {(rows: Loop[][], edges: Edges, most: number) => Loop[]}
 */
const connectRows = (rows, edges, most) => {
  /** @type {Loop[]} */
  const out = []
  /** @type {Set<Loop>} Lines that reach the row before, so can still be added to. */
  let open = new Set()
  for (const row of rows) {
    /** @type {Set<Loop>} */
    const next = new Set()
    for (const points of row) {
      const [x, y] = points[0]
      const [nearest] = [...open]
        .map((line) => {
          const end = line[line.length - 1]
          return { line, end, gap: Math.hypot(end[0] - x, end[1] - y) }
        })
        .filter(({ gap }) => gap <= most)
        .sort((a, b) => a.gap - b.gap)
        .filter(({ end }) => {
          const stroke = { points: [end, points[0]], closed: false }
          return cutLine(stroke, edges, true, 0)[0] === stroke
        })
      if (nearest) {
        nearest.line.push(...points)
        open.delete(nearest.line)
        next.add(nearest.line)
      } else {
        out.push(points)
        next.add(points)
      }
    }
    open = next
  }
  return out
}

/**
 * Fills a shape with straight parallel lines, cut where they meet its edge. Every other
 * line runs backwards, so the pen travels less between them.
 * @param {Shape} shape
 * @param {HatchOptions} options
 * @returns {Line[]} In order across the shape.
 * @throws {RangeError} A `RangeError` when an option is out of range.
 * @throws {TypeError} A `TypeError` when something isn't a shape, or an option isn't known.
 */
const hatch = (shape, options) => {
  const settings = fill(
    "options",
    options,
    { angle: 0, anchor: "page", offset: 0.5, connect: false, minLength: 0.2 },
    ["spacing"]
  )
  const { angle, anchor, offset, connect, minLength } = settings
  const spacing = checkPositive("spacing", options?.spacing)
  checkNumber("angle", angle)
  checkNumber("offset", offset)
  checkNotNegative("minLength", minLength)
  if (typeof connect !== "boolean") throw new TypeError("connect must be true or false.")
  const loops = readShape(shape)
  const [anchorX, anchorY] = anchorPoint(anchor, loops)
  if (!loops.length) return []

  // Turn the shape so the lines are level, then turn them back at the end.
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const turned = loops.map((loop) =>
    loop.map(([x, y]) => /** @type {[number, number]} */ ([x * cos + y * sin, y * cos - x * sin]))
  )
  const edges = new Edges(turned)
  const { x0, y0, x1, y1 } = boundsOf(turned)
  const start = anchorY * cos - anchorX * sin + offset * spacing
  const first = Math.ceil((y0 - start - edges.slack) / spacing)
  const last = Math.floor((y1 - start + edges.slack) / spacing)

  /** @type {Loop[][]} */
  const rows = []
  for (let k = first; k <= last; k++) {
    const y = start + k * spacing
    /** @type {Loop} */
    const points = [[x0 - spacing, y], [x1 + spacing, y]]
    // Turned round by its place on the page, so shapes that line up also match.
    if (k % 2) points.reverse()
    rows.push(cutLine({ points, closed: false }, edges, true, minLength).map((line) => line.points))
  }
  const lines = connect ? connectRows(rows, edges, spacing * MAX_CONNECT) : rows.flat()
  return lines.map((line) => ({
    points: line.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]),
    closed: false,
  }))
}

export { hatch }
