import { Edges, readShape } from "@liamegan1/shared"

/**
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {import("./index.js").Surface} Surface
 */

// Squares along the shape's longer side.
const DETAIL = 192
// How many squares go along the side of a larger one, and how many sizes there are.
const SPLIT = 4
const LEVELS = 4

/**
 * @typedef {Object} Square What's near a square of the page.
 * @property {number[][]} edges The edges that could be the nearest to somewhere in it.
 * @property {number} side 1 if it's all outside the shape, -1 if it's all inside, or 0 if an edge may cross it.
 */

/** How far a point is from an edge, squared. @type {(x: number, y: number, edge: number[]) => number} */
const squaredTo = (x, y, [ax, ay, ex, ey, squared]) => {
  const [px, py] = [x - ax, y - ay]
  const along = Math.min(1, Math.max(0, (px * ex + py * ey) / squared))
  const [dx, dy] = [px - ex * along, py - ey * along]
  return dx * dx + dy * dy
}

/**
 * A surface that's how far each point is from a shape's edge: 0 on the edge, larger
 * further out, and negative inside. Its {@link slope} points straight away from the edge,
 * and its {@link curl} runs alongside it.
 * @param {Shape} shape
 * @returns {Surface}
 * @throws {TypeError} A `TypeError` when it isn't a shape.
 */
const distance = (shape) => {
  const loops = readShape(shape)
  const shapeEdges = new Edges(loops)
  const { bounds } = shapeEdges
  if (!bounds) return () => Infinity
  const edges = loops.flatMap((loop) =>
    loop.flatMap(([ax, ay], i) => {
      const [bx, by] = loop[(i + 1) % loop.length]
      const [ex, ey] = [bx - ax, by - ay]
      return ex || ey ? [[ax, ay, ex, ey, ex * ex + ey * ey]] : []
    })
  )
  const size = Math.max(bounds.x1 - bounds.x0, bounds.y1 - bounds.y0) / DETAIL
  /** @type {(x: number, y: number) => number} */
  const sideOf = (x, y) => (shapeEdges.contains(x, y) ? -1 : 1)
  /** @type {Array<Map<number, Map<number, Square>>>} */
  const found = Array.from({ length: LEVELS }, () => new Map())
  /** @type {Square} */
  const everywhere = { edges, side: 0 }

  /**
   * Squares are worked out when they're first needed, from the larger square they're in.
   * @type {(col: number, row: number, level: number) => Square}
   */
  const squareAt = (col, row, level) => {
    if (level === LEVELS) return everywhere
    let cols = found[level].get(row)
    if (!cols) found[level].set(row, (cols = new Map()))
    let square = cols.get(col)
    if (!square) {
      const width = size * SPLIT ** level
      const [x, y] = [(col + 0.5) * width, (row + 0.5) * width]
      const around = squareAt(Math.floor(col / SPLIT), Math.floor(row / SPLIT), level + 1)
      const distances = around.edges.map((edge) => Math.sqrt(squaredTo(x, y, edge)))
      const nearest = distances.reduce((a, b) => Math.min(a, b), Infinity)
      const diagonal = width * Math.SQRT2 * 1.001
      square = {
        // Moving to a corner can bring one edge closer by half the diagonal, and take
        // another as much further away.
        edges: around.edges.filter((_, i) => distances[i] <= nearest + diagonal),
        side: around.side || (nearest > diagonal / 2 ? sideOf(x, y) : 0),
      }
      cols.set(col, square)
    }
    return square
  }

  return (x, y) => {
    const square = squareAt(Math.floor(x / size), Math.floor(y / size), 0)
    let nearest = Infinity
    for (const edge of square.edges) nearest = Math.min(nearest, squaredTo(x, y, edge))
    return Math.sqrt(nearest) * (square.side || sideOf(x, y))
  }
}

export { distance }
