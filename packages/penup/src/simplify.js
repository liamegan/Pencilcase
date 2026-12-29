import { distance, readLines } from "./lines.js"
import { DEFAULTS, checkNotNegative } from "./options.js"

/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 */

/** @type {(p: number[], a: number[], b: number[]) => number} */
const segmentDistance = ([px, py], [ax, ay], [bx, by]) => {
  const ex = bx - ax
  const ey = by - ay
  const squared = ex * ex + ey * ey
  const along = squared > 0 ? ((px - ax) * ex + (py - ay) * ey) / squared : 0
  const t = Math.min(1, Math.max(0, along))
  return Math.hypot(px - (ax + ex * t), py - (ay + ey * t))
}

/**
 * Marks the points from `a` to `b` that Ramer–Douglas–Peucker keeps.
 * @type {(points: number[][], a: number, b: number, tolerance: number, keep: Uint8Array) => void}
 */
const mark = (points, a, b, tolerance, keep) => {
  const stack = [[a, b]]
  for (let range = stack.pop(); range; range = stack.pop()) {
    const [i, j] = range
    let far = -1
    let most = tolerance
    for (let k = i + 1; k < j; k++) {
      const d = segmentDistance(points[k], points[i], points[j])
      if (d > most) {
        most = d
        far = k
      }
    }
    if (far < 0) continue
    keep[far] = 1
    stack.push([i, far], [far, j])
  }
}

/** @type {(line: Line, tolerance: number) => Line} */
const simplifyLine = (line, tolerance) => {
  const { points, closed } = line
  const n = points.length
  if (n < 3 || tolerance === 0) return line
  const around = closed ? [...points, points[0]] : points
  const keep = new Uint8Array(around.length)
  keep[0] = 1
  if (closed) {
    // A ring has no ends to work between, so split it at the point furthest from its first.
    let far = 0
    for (let i = 1; i < n; i++)
      if (distance(points[i], points[0]) > distance(points[far], points[0])) far = i
    keep[far] = 1
    mark(around, 0, far, tolerance, keep)
    mark(around, far, n, tolerance, keep)
  } else {
    keep[n - 1] = 1
    mark(around, 0, n - 1, tolerance, keep)
  }
  const kept = points.filter((_, i) => keep[i])
  // A ring this thin would collapse, so leave it alone.
  if (closed && kept.length < 3) return line
  return { points: kept, closed }
}

/** @type {(lines: Line[], tolerance: number) => Line[]} */
const simplifyLines = (lines, tolerance) => lines.map((line) => simplifyLine(line, tolerance))

/**
 * Drops points that make no visible difference. Every point you gave stays within
 * `tolerance` of the new line, and the ends don't move.
 * @param {Iterable<LineInput>} lines
 * @param {number} [tolerance] How far off a point can be. 0.02 by default, well under a pen's width in millimetres.
 * @returns {Line[]}
 * @throws {RangeError} A `RangeError` when `tolerance` is negative.
 * @throws {TypeError} A `TypeError` when something isn't a line.
 */
const simplify = (lines, tolerance = DEFAULTS.simplify) =>
  simplifyLines(readLines("lines", lines), checkNotNegative("tolerance", tolerance))

export { segmentDistance, simplify, simplifyLines }
