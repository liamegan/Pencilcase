import { checkNotNegative, distance, readLines, same } from "@liamegan1/shared"
import { endOf, startOf } from "./lines.js"
import { DEFAULTS } from "./options.js"
import { PointGrid } from "./point-grid.js"

/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 */

/** @type {(lines: Line[], tolerance: number) => Line[]} */
const joinLines = (lines, tolerance) => {
  const open = lines.filter(({ closed }) => !closed)
  const out = lines.filter(({ closed }) => closed)
  // Point 2i is the start of open line i, and 2i + 1 its end.
  const ends = new PointGrid(open.flatMap((line) => [startOf(line), endOf(line)]))
  /** @type {(i: number) => void} */
  const take = (i) => {
    ends.remove(2 * i)
    ends.remove(2 * i + 1)
  }

  /**
   * Everything that carries on from a point, in order.
   * @type {(tip: [number, number]) => Array<[number, number]>}
   */
  const follow = (tip) => {
    const found = []
    for (;;) {
      const id = ends.nearest(tip, tolerance)
      if (id < 0) return found
      take(id >> 1)
      const { points } = open[id >> 1]
      const next = id & 1 ? [...points].reverse() : points
      for (const point of same(next[0], tip) ? next.slice(1) : next) found.push(point)
      tip = next[next.length - 1]
    }
  }

  open.forEach((line, i) => {
    if (!ends.has(2 * i)) return
    take(i)
    const after = follow(endOf(line))
    const before = follow(startOf(line)).reverse()
    const points = [...before, ...line.points, ...after]
    const start = points[0]
    const end = points[points.length - 1]
    const closed = points.length > 3 && distance(start, end) <= tolerance
    if (closed && same(start, end)) points.pop()
    out.push({ points, closed })
  })
  return out
}

/**
 * Joins lines whose ends meet, turning them round where needed, so the pen lifts less
 * often. A line that comes back to its start becomes closed, and closed lines are left
 * alone. Where several ends meet, the nearest is taken.
 * @param {Iterable<LineInput>} lines
 * @param {number} [tolerance] How close ends have to be. 0.05 by default.
 * @returns {Line[]} Closed lines first.
 * @throws {RangeError} A `RangeError` when `tolerance` is negative.
 * @throws {TypeError} A `TypeError` when something isn't a line.
 */
const join = (lines, tolerance = DEFAULTS.join) =>
  joinLines(readLines("lines", lines), checkNotNegative("tolerance", tolerance))

export { join, joinLines }
