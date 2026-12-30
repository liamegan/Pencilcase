const open = (...points) => ({ points, closed: false })
const ring = (...points) => ({ points, closed: true })

/** A rectangle, as a loop. */
const rect = (x, y, width, height) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]]

const circle = (x, y, r, count = 90) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })

/** Mulberry32, so every run tests the same shapes. */
const makeRandom = (seed) => {
  let a = seed
  return (min = 0, max = 1) => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return min + ((max - min) * ((t ^ (t >>> 14)) >>> 0)) / 2 ** 32
  }
}

/** A star-shaped loop with a random outline, often concave. */
const blob = (random, x, y) => {
  const count = Math.floor(random(5, 15))
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    const r = random(4, 20)
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })
}

/** Whether a point is inside, worked out the plain way. */
const isInside = (loops, [x, y]) => {
  let inside = false
  for (const loop of loops)
    loop.forEach(([ax, ay], i) => {
      const [bx, by] = loop[(i + 1) % loop.length]
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside
    })
  return inside
}

const segmentsOf = (lines) =>
  lines.flatMap(({ points, closed }) =>
    (closed ? [...points, points[0]] : points).slice(1).map((b, i) => [points[i], b])
  )

const inkLength = (lines) =>
  segmentsOf(lines).reduce((sum, [a, b]) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)

/** Points along every segment, clear of its ends. */
const samples = (lines) =>
  segmentsOf(lines).flatMap(([a, b]) =>
    [0.01, 0.25, 0.5, 0.75, 0.99].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  )

const distanceToEdge = (loops, [x, y]) =>
  Math.min(
    ...segmentsOf(loops.map((points) => ({ points, closed: true }))).map(([[ax, ay], [bx, by]]) => {
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
      return Math.hypot(ax + dx * t - x, ay + dy * t - y)
    })
  )

/** Rounds coordinates, so rounding errors don't matter when comparing. */
const tidy = (lines) =>
  lines.map(({ points, closed }) => ({
    points: points.map((p) => p.map((v) => Math.round(v * 1e6) / 1e6 + 0)),
    closed,
  }))

export { blob, circle, distanceToEdge, inkLength, isInside, makeRandom, open, rect, ring, samples, tidy }
