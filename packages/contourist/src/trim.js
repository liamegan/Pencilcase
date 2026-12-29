import { lengthOf } from "./contour.js"
import { hash } from "./noise.js"

/**
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./rings.js").Stroke} Stroke
 */

/** @type {(line: Point[]) => boolean} */
const isLoop = (line) => {
  const [x, y] = line[line.length - 1]
  return line.length > 3 && Math.hypot(line[0][0] - x, line[0][1] - y) < 1e-6
}

/** A line's points, with the first repeated at the end of a closed one.
 * @type {(stroke: {points: Point[], closed: boolean}) => Point[]} */
const unrolled = ({ points, closed }) => (closed ? [...points, points[0]] : points)

/**
 * Turns a loop to begin at its top, as contouring may begin it anywhere.
 * @type {(line: Point[]) => Point[]}
 */
const fromTop = (line) => {
  let top = 0
  line.forEach(([, y], i) => {
    if (y < line[top][1]) top = i
  })
  return [...line.slice(top, -1), ...line.slice(0, top + 1)]
}

/**
 * The stretch of a line between two distances along it.
 * @type {(line: Point[], from: number, to: number) => Point[]}
 */
const stretch = (line, from, to) => {
  /** @type {Point[]} */
  const points = []
  let passed = 0
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const length = Math.hypot(bx - ax, by - ay)
    /** @type {(distance: number) => Point} */
    const at = (distance) => {
      const t = (distance - passed) / length
      return [ax + (bx - ax) * t, ay + (by - ay) * t]
    }
    if (length && passed + length > from && passed < to) {
      if (!points.length) points.push(passed < from ? at(from) : [ax, ay])
      points.push(passed + length > to ? at(to) : [bx, by])
    }
    passed += length
  }
  return points
}

/**
 * Keeps only part of each line, more or less as the steps go on.
 * @param {Stroke[]} strokes
 * @param {number} last The furthest any line gets.
 * @param {{length: {start: number, end: number, from: number, vary: number}, seed: number}} settings
 * @returns {Stroke[]}
 */
const trimStrokes = (strokes, last, { length, seed }) => {
  if (length.start >= 1 && length.end >= 1) return strokes
  return strokes.flatMap((stroke) => {
    const { span, step, order, closed, points } = stroke
    // A whole spiral spans many steps, so it goes by its middle.
    const time = (span[0] + span[1]) / 2 / last
    const share = length.start + (length.end - length.start) * time
    if (share >= 1) return [stroke]
    if (points.length < 2) return []
    const opened = unrolled({ points, closed })
    const loops = isLoop(opened)
    const whole = loops ? fromTop(opened) : opened
    const total = lengthOf(whole)
    // Moving towards a random place, not by a random amount, never overruns the ends.
    const random = hash(step ?? 0, order, seed + 500)
    const at = length.from + (random - length.from) * length.vary
    const start = total * (1 - share) * at
    const part = stretch(whole, start, start + total * share)
    if (part.length < 2) return []
    return [
      {
        ...stroke,
        closed: false,
        points: part,
        start,
        whole: { points: loops ? whole.slice(0, -1) : whole, closed: loops },
      },
    ]
  })
}

export { isLoop, trimStrokes, unrolled }
