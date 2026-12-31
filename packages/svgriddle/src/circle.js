import { TAU, mod } from "./geometry.js"
import { contains } from "./arrangement.js"

/**
 * @typedef {import("./arrangement.js").Edge} Edge
 * @typedef {import("./arrangement.js").Loop} Loop
 * @typedef {import("./arrangement.js").Vertex} Vertex
 * @typedef {{x: number, y: number, half: number, room: number}} Square `room` is how far its middle is from the edge, or below 0 outside.
 */

// How close to the largest possible circle to get, as a share of the shape's longer side.
const PRECISION = 5e-4
// The smallest nudge to finish with, as a share of that.
const FINISH = 1e-3
const NUDGES = Array.from({ length: 8 }, (_, i) => [Math.cos((i * TAU) / 8), Math.sin((i * TAU) / 8)])

/** @type {(vertices: Vertex[], e: Edge, x: number, y: number) => number} */
const distanceTo = (vertices, e, x, y) => {
  const [a, b] = [vertices[e.a], vertices[e.b]]
  if (e.arc) {
    if (mod(Math.atan2(y - e.cy, x - e.cx) - e.a0, TAU) <= e.span)
      return Math.abs(Math.hypot(x - e.cx, y - e.cy) - e.r)
    return Math.min(Math.hypot(x - a.x, y - a.y), Math.hypot(x - b.x, y - b.y))
  }
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(a.x + dx * t - x, a.y + dy * t - y)
}

/**
 * The largest circle that fits in a region. It divides the region into squares, and keeps
 * dividing the most promising until none could hold a larger circle.
 * @type {(vertices: Vertex[], edges: Edge[], region: {loops: Loop[], box: import("./index.js").Bounds, point: [number, number]}) => import("./index.js").Circle}
 */
const largestCircle = (vertices, edges, region) => {
  const { x0, y0, x1, y1 } = region.box
  const sides = [...new Set(region.loops.flat().map((h) => h >> 1))].map((id) => edges[id])
  /** @type {(x: number, y: number, half: number) => Square} */
  const squareAt = (x, y, half) => {
    let nearest = Infinity
    for (const e of sides) nearest = Math.min(nearest, distanceTo(vertices, e, x, y))
    return { x, y, half, room: contains(vertices, edges, region, x, y) ? nearest : -nearest }
  }

  const [width, height] = [x1 - x0, y1 - y0]
  const precision = Math.max(width, height) * PRECISION
  const size = Math.min(width, height)
  // The middle goes first, so it wins where several places are as good, as in a rectangle.
  let best = squareAt((x0 + x1) / 2, (y0 + y1) / 2, 0)
  const inside = squareAt(...region.point, 0)
  if (inside.room > best.room + precision) best = inside

  /** @type {Square[]} */
  let squares = []
  for (let x = x0 + size / 2; x < x1 + size / 2; x += size)
    for (let y = y0 + size / 2; y < y1 + size / 2; y += size) squares.push(squareAt(x, y, size / 2))
  while (squares.length) {
    for (const square of squares) if (square.room > best.room + precision) best = square
    squares = squares
      .filter(({ half, room }) => room + half * Math.SQRT2 > best.room + precision)
      .flatMap(({ x, y, half }) => {
        const h = half / 2
        return [squareAt(x - h, y - h, h), squareAt(x + h, y - h, h), squareAt(x - h, y + h, h), squareAt(x + h, y + h, h)]
      })
  }
  // The search stops when it's close enough, so nudge the circle the rest of the way.
  for (let step = precision; step > precision * FINISH; ) {
    const [nudged] = NUDGES.map(([x, y]) => squareAt(best.x + x * step, best.y + y * step, 0)).sort(
      (p, q) => q.room - p.room
    )
    if (nudged.room > best.room + step * FINISH) best = nudged
    else step /= 2
  }
  return { centre: [best.x, best.y], radius: best.room }
}

export { largestCircle }
