import { checkPositive, fill, isPoint, readShape } from "@liamegan1/shared"
import { checkFunction } from "./fields.js"

/**
 * @typedef {import("./index.js").AroundOptions} AroundOptions
 * @typedef {import("./index.js").Loop} LoopInput
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {import("./index.js").Surface} Surface
 * @typedef {Array<[number, number]>} Loop
 */

/**
 * @typedef {Object} Obstacle Distances from an obstacle's edge on a grid, negative inside it.
 * @property {Loop[]} loops
 * @property {Float64Array} distances
 * @property {number} col0 The grid's first column, counted from the page's origin, so every obstacle's grid lines up.
 * @property {number} row0
 * @property {number} cols
 * @property {number} rows
 */

// Grid squares across the reach or the smallest obstacle, whichever is less, and the most
// along the side of any grid.
const DETAIL = 24
const MAX_SIDE = 512
// Squares needed past the reach, for the curves that are fitted between them.
const PAD = 4

/**
 * 0 at an obstacle's edge, rising to 1 where the reach ends. It's flat there, so the
 * bend has no visible start. From Bridson, Hourihan and Nordenstam's "Curl-noise for
 * procedural fluid flow" (2007).
 * @type {(share: number) => number}
 */
const ramp = (share) => {
  if (share >= 1) return 1
  if (share <= -1) return -1
  const squared = share * share
  return share * (15 / 8 - squared * (10 / 8 - (3 / 8) * squared))
}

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

/** @type {(loops: Loop[], cell: number, reach: number) => Obstacle} */
const measure = (loops, cell, reach) => {
  const { x0, y0, x1, y1 } = boundsOf(loops)
  const pad = reach + PAD * cell
  const col0 = Math.floor((x0 - pad) / cell)
  const row0 = Math.floor((y0 - pad) / cell)
  const cols = Math.ceil((x1 + pad) / cell) - col0 + 1
  const rows = Math.ceil((y1 + pad) / cell) - row0 + 1
  // Anything further out than this is past the reach, so its distance doesn't matter.
  const distances = new Float64Array(cols * rows).fill(pad)
  const edges = loops.flatMap((loop) => loop.map((a, i) => [...a, ...loop[(i + 1) % loop.length]]))

  for (const [ax, ay, bx, by] of edges) {
    const [ex, ey] = [bx - ax, by - ay]
    const squared = ex * ex + ey * ey
    const firstCol = Math.max(0, Math.floor((Math.min(ax, bx) - pad) / cell) - col0)
    const lastCol = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + pad) / cell) - col0)
    const firstRow = Math.max(0, Math.floor((Math.min(ay, by) - pad) / cell) - row0)
    const lastRow = Math.min(rows - 1, Math.ceil((Math.max(ay, by) + pad) / cell) - row0)
    for (let row = firstRow; row <= lastRow; row++) {
      const py = (row + row0) * cell - ay
      for (let col = firstCol; col <= lastCol; col++) {
        const px = (col + col0) * cell - ax
        const along = squared ? Math.min(1, Math.max(0, (px * ex + py * ey) / squared)) : 0
        const [dx, dy] = [px - ex * along, py - ey * along]
        const distance = Math.sqrt(dx * dx + dy * dy)
        const i = row * cols + col
        if (distance < distances[i]) distances[i] = distance
      }
    }
  }
  for (let row = 0; row < rows; row++) {
    const y = (row + row0) * cell
    const crossings = edges
      .filter(([, ay, , by]) => ay > y !== by > y)
      .map(([ax, ay, bx, by]) => ax + ((y - ay) / (by - ay)) * (bx - ax))
      .sort((a, b) => a - b)
    for (let k = 0; k + 1 < crossings.length; k += 2) {
      const last = Math.min(cols - 1, Math.floor(crossings[k + 1] / cell) - col0)
      for (let col = Math.max(0, Math.ceil(crossings[k] / cell) - col0); col <= last; col++)
        distances[row * cols + col] *= -1
    }
  }
  return { loops, distances, col0, row0, cols, rows }
}

/** Catmull and Rom's weights for the four values round a point. @type {(t: number) => [number, number, number, number]} */
const weights = (t) => {
  const [t2, t3] = [t * t, t * t * t]
  return [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2]
}

/**
 * The distance at a point, or Infinity if it's off the grid. It's smooth from one square
 * to the next, as a sudden change of slope would put a kink in the flow.
 * @type {(obstacle: Obstacle, x: number, y: number, cell: number) => number}
 */
const distanceTo = ({ distances, col0, row0, cols, rows }, x, y, cell) => {
  const [u, v] = [x / cell - col0, y / cell - row0]
  const [col, row] = [Math.floor(u), Math.floor(v)]
  if (!(col >= 1 && row >= 1 && col < cols - 2 && row < rows - 2)) return Infinity
  const [a0, a1, a2, a3] = weights(u - col)
  const down = weights(v - row)
  let sum = 0
  for (let k = 0; k < 4; k++) {
    const i = (row - 1 + k) * cols + col - 1
    sum += down[k] * (a0 * distances[i] + a1 * distances[i + 1] + a2 * distances[i + 2] + a3 * distances[i + 3])
  }
  return sum
}

/** Whether two obstacles touch or overlap, or are too close for the grid to tell. @type {(a: Obstacle, b: Obstacle, cell: number) => boolean} */
const touches = (a, b, cell) => {
  const lastCol = Math.min(a.col0 + a.cols, b.col0 + b.cols)
  const lastRow = Math.min(a.row0 + a.rows, b.row0 + b.rows)
  for (let row = Math.max(a.row0, b.row0); row < lastRow; row++)
    for (let col = Math.max(a.col0, b.col0); col < lastCol; col++)
      if (
        a.distances[(row - a.row0) * a.cols + col - a.col0] < cell &&
        b.distances[(row - b.row0) * b.cols + col - b.col0] < cell
      )
        return true
  return false
}

/**
 * Sorts obstacles into groups that touch. A group's edge has to be at one height, or the
 * flow would run into it.
 * @type {(obstacles: Obstacle[], cell: number) => Obstacle[][]}
 */
const groupTouching = (obstacles, cell) => {
  /** @type {Obstacle[][]} */
  let groups = []
  for (const obstacle of obstacles) {
    const touching = groups.filter((group) => group.some((other) => touches(obstacle, other, cell)))
    groups = groups.filter((group) => !touching.includes(group))
    groups.push([...touching.flat(), obstacle])
  }
  return groups
}

/**
 * The surface's average height along a group's outline. At any other height, the flow
 * could circle an obstacle instead of parting to pass it.
 * @type {(surface: Surface, group: Obstacle[], cell: number) => number}
 */
const averageAlong = (surface, group, cell) => {
  /** @type {(skipHidden: boolean) => number} */
  const average = (skipHidden) => {
    let sum = 0
    let total = 0
    for (const obstacle of group) {
      for (const loop of obstacle.loops) {
        loop.forEach(([ax, ay], i) => {
          const [bx, by] = loop[(i + 1) % loop.length]
          const length = Math.hypot(bx - ax, by - ay)
          const count = Math.ceil(length / cell)
          for (let k = 0; k < count; k++) {
            const t = (k + 0.5) / count
            const [x, y] = [ax + (bx - ax) * t, ay + (by - ay) * t]
            // Part of an edge that's inside another obstacle isn't on the outline.
            if (skipHidden && group.some((other) => other !== obstacle && distanceTo(other, x, y, cell) < 0))
              continue
            sum += (surface(x, y) * length) / count
            total += length / count
          }
        })
      }
    }
    return sum / total
  }
  const outline = average(true)
  // Obstacles that are exactly on top of each other can hide the whole outline.
  return Number.isNaN(outline) ? average(false) : outline
}

/**
 * Bends a surface round obstacles, so that its {@link curl} flows along their edges and
 * never into them. The flow parts in front of each one and meets again behind it.
 * Obstacles that touch or overlap count as one.
 * @param {Surface} surface
 * @param {Iterable<LoopInput | Shape>} obstacles Each a loop, or a list of loops if it has holes or separate parts.
 * @param {AroundOptions} options
 * @returns {Surface} To pass to {@link curl}. Its values inside an obstacle mean nothing.
 * @throws {RangeError} A `RangeError` when `reach` isn't above 0.
 * @throws {TypeError} A `TypeError` when something isn't a surface or a shape, or an option isn't known.
 */
const around = (surface, obstacles, options) => {
  checkFunction("surface", surface)
  fill("options", options, {}, ["reach"])
  const reach = checkPositive("reach", options?.reach)
  if (typeof obstacles === "string" || typeof obstacles?.[Symbol.iterator] !== "function")
    throw new TypeError("obstacles must be a list of shapes.")
  const given = [...obstacles]
  if (isPoint(given[0]))
    throw new TypeError("obstacles must be a list of shapes. Put a single one in a list: [points].")
  const shapes = given
    .map((/** @type {any} */ shape, i) =>
      readShape(isPoint(shape?.[0]) || shape?.points ? [shape] : shape, `obstacles[${i}]`)
    )
    .filter((loops) => loops.length)
  if (!shapes.length) return surface

  const sizes = shapes.map((loops) => {
    const { x0, y0, x1, y1 } = boundsOf(loops)
    return Math.max(x1 - x0, y1 - y0)
  })
  const cell = Math.max(
    Math.min(reach, ...sizes) / DETAIL,
    (Math.max(...sizes) + 2 * reach) / (MAX_SIDE - 2 * PAD - 2)
  )
  const groups = groupTouching(shapes.map((loops) => measure(loops, cell, reach)), cell)
  const heights = groups.map((group) => averageAlong(surface, group, cell))

  return (x, y) => {
    const open = surface(x, y)
    let nearest = -1
    /** @type {Array<[number, number]>} */
    const near = []
    groups.forEach((group, i) => {
      let distance = Infinity
      for (const obstacle of group) distance = Math.min(distance, distanceTo(obstacle, x, y, cell))
      if (distance >= reach) return
      near.push([distance, heights[i]])
      if (nearest < 0 || distance < near[nearest][0]) nearest = near.length - 1
    })
    if (nearest < 0) return open

    // A weighted average of the open surface and each obstacle's height. The weights are
    // set so that only an obstacle's own height is left at its edge, and only the open
    // surface at the end of every reach. It's worked out from the nearest obstacle,
    // because its own ramp is the only one that can be 0.
    const [distance, height] = near[nearest]
    let total = 1
    let sum = open
    for (let i = 0; i < near.length; i++) {
      if (i === nearest) continue
      const share = ramp(near[i][0] / reach)
      if (share < 1e-12) return height
      const weight = (1 - share) / share
      total += weight
      sum += weight * near[i][1]
    }
    const share = ramp(distance / reach)
    // Inside an obstacle the total could reach 0, so carry on as it was at the edge.
    return height + (share * (sum - total * height)) / (1 + Math.max(0, share) * (total - 1))
  }
}

export { around }
