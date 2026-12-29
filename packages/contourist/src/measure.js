/** @typedef {import("./grid.js").Point} Point */

/**
 * @typedef {Object} Measure A line's geometry, worked out once.
 * @property {Point[]} points With the first repeated at the end of a closed line, and no two the same in a row.
 * @property {boolean} closed
 * @property {Float64Array} along Distance to each point.
 * @property {number} length
 * @property {Float64Array} starts Heading at the start of each segment, in radians. Headings build up rather than wrapping at a full turn.
 * @property {Float64Array} ends Heading at the end of each segment.
 * @property {number} winding How much the heading grows in one lap of a closed line.
 */

// Bends sharper than this are corners. Gentler ones are taken as a curve that the points
// only approximate, so the heading turns smoothly along it.
const CORNER = (40 * Math.PI) / 180

/** @type {(a: number) => number} */
const wrapTurn = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2))

/** @type {(line: Point[], closed: boolean) => Measure} */
const measure = (line, closed) => {
  /** @type {Point[]} */
  const points = []
  for (const [x, y] of closed ? [...line, line[0]] : line) {
    const last = points[points.length - 1]
    if (!last || Math.hypot(x - last[0], y - last[1]) > 1e-9) points.push([x, y])
  }
  const count = Math.max(0, points.length - 1)
  const along = new Float64Array(points.length)
  const headings = new Float64Array(count)
  for (let k = 0; k < count; k++) {
    const dx = points[k + 1][0] - points[k][0]
    const dy = points[k + 1][1] - points[k][1]
    along[k + 1] = along[k] + Math.hypot(dx, dy)
    const heading = Math.atan2(dy, dx)
    headings[k] = k ? headings[k - 1] + wrapTurn(heading - headings[k - 1]) : heading
  }

  const starts = headings.slice()
  const ends = headings.slice()
  /** @type {(before: number, after: number, turn: number) => void} */
  const join = (before, after, turn) => {
    if (Math.abs(turn) > CORNER) return
    const a = along[before + 1] - along[before]
    const b = along[after + 1] - along[after]
    // Weighted so that points on a circle get exactly its tangent.
    ends[before] = headings[before] + (turn * a) / (a + b)
    starts[after] = headings[after] - (turn * b) / (a + b)
  }
  for (let k = 1; k < count; k++) join(k - 1, k, headings[k] - headings[k - 1])
  let winding = 0
  if (closed && count > 1) {
    const turn = wrapTurn(headings[0] - headings[count - 1])
    winding = headings[count - 1] + turn - headings[0]
    join(count - 1, 0, turn)
  } else if (count > 1) {
    // Carry the curve on to the ends.
    starts[0] = 2 * headings[0] - ends[0]
    ends[count - 1] = 2 * headings[count - 1] - starts[count - 1]
  }
  return { points, closed, along, length: along[count] ?? 0, starts, ends, winding }
}

/**
 * Which segment a distance falls on, and how far along it, 0..1. Closed lines wrap, and
 * past the ends of an open one it's outside 0..1.
 * @type {(m: Measure, distance: number) => {k: number, t: number, laps: number}}
 */
const locate = ({ along, closed, length }, distance) => {
  const laps = closed ? Math.floor(distance / length) : 0
  const d = distance - laps * length
  let low = 0
  let high = along.length - 2
  while (low < high) {
    const middle = (low + high + 1) >> 1
    if (along[middle] <= d) low = middle
    else high = middle - 1
  }
  return { k: low, t: (d - along[low]) / (along[low + 1] - along[low]), laps }
}

/** @type {(m: Measure, distance: number) => {x: number, y: number, heading: number, bend: number}} */
const frameAt = (m, distance) => {
  const { points, along, starts, ends, winding } = m
  const { k, t, laps } = locate(m, distance)
  const turn = ends[k] - starts[k]
  // Past an open line's ends it carries on straight, in the direction it ended.
  if (t < 0 || t > 1) {
    const end = t < 0 ? 0 : k + 1
    const heading = t < 0 ? starts[0] : ends[k]
    const past = distance - along[end]
    const [x, y] = points[end]
    return { x: x + Math.cos(heading) * past, y: y + Math.sin(heading) * past, heading, bend: 0 }
  }
  const [ax, ay] = points[k]
  const [bx, by] = points[k + 1]
  return {
    x: ax + (bx - ax) * t,
    y: ay + (by - ay) * t,
    heading: starts[k] + turn * t + laps * winding,
    bend: turn / (along[k + 1] - along[k]),
  }
}

/**
 * Distances of the line's points that lie strictly between two others.
 * @type {(m: Measure, from: number, to: number) => {distance: number, index: number}[]}
 */
const pointsBetween = (m, from, to) => {
  const { along, closed, length } = m
  const margin = length * 1e-9
  const found = []
  const first = locate(m, from)
  // The first and last points of a closed line are the same one.
  const count = closed ? along.length - 1 : along.length
  let index = first.t < 0 ? 0 : first.k + 1
  let laps = first.laps
  for (;;) {
    if (index >= count) {
      if (!closed) break
      index -= count
      laps++
    }
    const distance = along[index] + laps * length
    if (distance >= to - margin) break
    if (distance > from + margin) found.push({ distance, index })
    index++
  }
  return found
}

/**
 * How far the heading swings between two distances, in radians.
 * @type {(m: Measure, from: number, to: number) => number}
 */
const swing = (m, from, to) => {
  const { along, starts, ends, winding, length, closed } = m
  const headings = [frameAt(m, from).heading, frameAt(m, to).heading]
  const segments = along.length - 1
  for (const { distance, index } of pointsBetween(m, from, to)) {
    const base = (closed ? Math.floor((distance + length * 1e-9) / length) : 0) * winding
    if (index < segments) headings.push(starts[index] + base)
    if (index > 0) headings.push(ends[index - 1] + base)
    else if (closed) headings.push(ends[segments - 1] + base - winding)
  }
  return Math.max(...headings) - Math.min(...headings)
}

export { CORNER, frameAt, locate, measure, pointsBetween, swing, wrapTurn }
