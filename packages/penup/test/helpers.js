import { segmentDistanceSq } from "@liamegan1/shared"
import { lengthOf } from "../src/lines.js"

const open = (...points) => ({ points, closed: false })
const ring = (...points) => ({ points, closed: true })

const rect = (x, y, width, height) =>
  ring([x, y], [x + width, y], [x + width, y + height], [x, y + height])

const circle = (x, y, r, count = 90) =>
  ring(
    ...Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      return [x + r * Math.cos(a), y + r * Math.sin(a)]
    })
  )

const reversed = ({ points, closed }) => ({ points: [...points].reverse(), closed })

/** Parallel lines across a square, all inside it. */
const hatch = (x, y, size, spacing, angle) => {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const half = size / 2 / (Math.abs(c) + Math.abs(s))
  const lines = []
  for (let across = -half; across <= half; across += spacing)
    lines.push(
      open(
        ...[-half, half].map((along) => [
          x + size / 2 + along * c - across * s,
          y + size / 2 + along * s + across * c,
        ])
      )
    )
  return lines
}

/** Mulberry32, so every run tests the same drawing. */
const makeRandom = (seed) => {
  let a = seed
  const value = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
  const range = (min, max) => min + (max - min) * value()
  const shuffle = (items) => {
    const out = [...items]
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(value() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  return { value, range, shuffle }
}

const segmentsOf = (lines) =>
  lines.flatMap(({ points, closed }) =>
    (closed ? [...points, points[0]] : points).slice(1).map((b, i) => [points[i], b])
  )

/** Each segment as text, ignoring direction and order. */
const segmentSet = (lines) =>
  segmentsOf(lines)
    .map((ends) => ends.map(([x, y]) => `${x.toFixed(9)},${y.toFixed(9)}`).sort().join("|"))
    .sort()

/** The furthest any of one drawing's ink is from the other's. */
const inkDistance = (from, to, step = 0.25) => {
  const others = segmentsOf(to)
  let worst = 0
  for (const [a, b] of segmentsOf(from)) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k <= n; k++) {
      const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
      let best = Infinity
      for (const [c, d] of others) best = Math.min(best, Math.sqrt(segmentDistanceSq(...p, ...c, ...d)))
      worst = Math.max(worst, best)
    }
  }
  return worst
}

const inkLength = (lines) => lines.reduce((sum, line) => sum + lengthOf(line), 0)

export {
  circle,
  hatch,
  inkDistance,
  inkLength,
  makeRandom,
  open,
  rect,
  reversed,
  ring,
  segmentSet,
}
