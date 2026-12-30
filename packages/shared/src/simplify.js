/** @typedef {import("./lines.js").Point} Point */

/** @type {(px: number, py: number, ax: number, ay: number, bx: number, by: number) => number} */
const segmentDistanceSq = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax
  const dy = by - ay
  const len = dx * dx + dy * dy
  const t = len ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / len)) : 0
  const ex = px - ax - t * dx
  const ey = py - ay - t * dy
  return ex * ex + ey * ey
}

/**
 * Douglas-Peucker on an open line.
 * @param {Point[]} points
 * @param {number} tolerance Furthest a dropped point may sit from the result.
 * @returns {Point[]}
 */
const simplifyLine = (points, tolerance) => {
  if (tolerance <= 0 || points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  for (let pair = stack.pop(); pair; pair = stack.pop()) {
    const [a, b] = pair
    const [ax, ay] = points[a]
    const [bx, by] = points[b]
    let worst = tolerance * tolerance
    let index = -1
    for (let i = a + 1; i < b; i++) {
      const d = segmentDistanceSq(points[i][0], points[i][1], ax, ay, bx, by)
      if (d > worst) [worst, index] = [d, i]
    }
    if (index < 0) continue
    keep[index] = 1
    stack.push([a, index], [index, b])
  }
  return points.filter((_, i) => keep[i])
}

/**
 * Douglas-Peucker on a closed loop, without a repeated last point.
 * @param {Point[]} loop
 * @param {number} tolerance
 * @returns {Point[]}
 */
const simplifyLoop = (loop, tolerance) => {
  if (tolerance <= 0 || loop.length < 4) return loop
  const [ox, oy] = loop[0]
  let far = 0
  let farthest = -1
  loop.forEach(([x, y], i) => {
    const d = (x - ox) ** 2 + (y - oy) ** 2
    if (d > farthest) [far, farthest] = [i, d]
  })
  const there = simplifyLine(loop.slice(0, far + 1), tolerance)
  const back = simplifyLine([...loop.slice(far), loop[0]], tolerance)
  const simple = [...there, ...back.slice(1, -1)]
  return simple.length > 2 ? simple : loop
}

export { segmentDistanceSq, simplifyLine, simplifyLoop }
