import { simplifyLine } from "./contour.js"
import { hash, noise } from "./noise.js"
import { isLoop, unrolled } from "./trim.js"

/**
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./rings.js").Stroke} Stroke
 * @typedef {import("./options.js").Settings} Settings
 */

// Steepness of the curve that spreads the pen's noise evenly over 0..1.
const EVENNESS = 4.5

/**
 * Gradient noise bunches up around 0; this spreads it evenly over 0..1.
 * @type {(v: number) => number}
 */
const even = (v) => 1 / (1 + Math.exp(-v * EVENNESS))

/**
 * Adds points so none are further apart than `gap`, keeping the corners.
 * @type {(line: Point[], gap: number) => Point[]}
 */
const resample = (line, gap) => {
  const points = [line[0]]
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const count = Math.ceil(Math.hypot(bx - ax, by - ay) / gap)
    for (let k = 1; k < count; k++) {
      points.push([ax + ((bx - ax) * k) / count, ay + ((by - ay) * k) / count])
    }
    points.push([bx, by])
  }
  return points
}

/** @type {(points: Point[]) => Float64Array} */
const lengthsAlong = (points) => {
  const along = new Float64Array(points.length)
  for (let i = 1; i < points.length; i++) {
    const dx = points[i][0] - points[i - 1][0]
    const dy = points[i][1] - points[i - 1][1]
    along[i] = along[i - 1] + Math.hypot(dx, dy)
  }
  return along
}

/**
 * Shakes lines and lifts the pen along them, more or less as the steps go on.
 * @param {Stroke[]} strokes
 * @param {number} last The furthest any line gets.
 * @param {Pick<Settings, "wobble" | "gaps" | "buildUp" | "seed" | "tolerance">} settings
 * @returns {Stroke[]}
 */
const applyChaos = (strokes, last, { wobble, gaps, buildUp, seed: base, tolerance }) => {
  const wobbles = wobble.start > 0 || wobble.end > 0
  const lifts = gaps.start > 0 || gaps.end > 0
  if (!wobbles && !lifts) return strokes
  const seed = base * 16 + 1000
  const detail = lifts ? gaps.sample : Math.max(gaps.sample, wobble.size / 8)

  /** @type {(point: Point, step: number, time: number) => Point} */
  const shake = ([x, y], step, time) => {
    const amount = wobble.start + (wobble.end - wobble.start) * time
    const u = x / wobble.size + step * wobble.vary
    const v = y / wobble.size + step * wobble.vary * 0.618
    return [x + noise(u, v, seed) * amount, y + noise(u, v, seed + 1) * amount]
  }

  /** @type {(stroke: Stroke) => Stroke[]} */
  const breakUp = (stroke) => {
    if (stroke.points.length < 2) return []
    const { span, order } = stroke
    const step = stroke.step ?? 0
    const line = unrolled(stroke)
    const points = resample(line, detail)
    const along = lengthsAlong(points)
    const length = along[along.length - 1] || 1
    const random = hash(step, order, seed)
    const lane = Math.floor(random * 1e6) + 0.5
    const wander = (/** @type {number} */ v, channel = 0) => even(noise(v, lane, seed + 2 + channel))
    /** @type {(x: number, y: number, channel?: number) => number} */
    const patch = (x, y, channel = 0) => even(noise(x, y, seed + 9 + channel))
    /** How far through the drawing a point is, given its share of this line. */
    const timeAt = (/** @type {number} */ share) => (span[0] + (span[1] - span[0]) * share) / last

    /** @type {{from: number, to: number, points: Point[]}[]} */
    const parts = []
    /** @type {(typeof parts)[number] | null} */
    let part = null
    let isWhole = true
    points.forEach((point, i) => {
      const time = timeAt(along[i] / length)
      const curved = Math.pow(time, buildUp)
      const [x, y] = point
      const amount = gaps.start + (gaps.end - gaps.start) * curved
      const draws =
        !lifts ||
        gaps.pen({
          gaps: amount, size: gaps.size, time, along: along[i], length, x, y, step, random, wander, patch,
        })
      if (!draws) {
        part = null
        isWhole = false
        return
      }
      if (!part) parts.push((part = { from: along[i], to: along[i], points: [] }))
      part.to = along[i]
      part.points.push(wobbles ? shake(point, step, curved) : point)
    })

    /** @type {(part: Point[]) => Point[]} */
    const tidy = (part) => simplifyLine(part, tolerance)
    if (isWhole && !stroke.whole) {
      return [{ ...stroke, closed: false, points: tidy(parts[0].points) }]
    }
    // A loop's start is an arbitrary place, so it shouldn't show as a break.
    if (parts.length > 1 && isLoop(line)) {
      const first = parts[0]
      const final = parts[parts.length - 1]
      if (first.from === 0 && final.to === length) {
        parts[0] = {
          from: final.from,
          to: final.to + first.to,
          points: [...final.points, ...first.points.slice(1)],
        }
        parts.pop()
      }
    }

    const whole = stroke.whole ?? { points: stroke.points, closed: stroke.closed }
    const finish = wobbles
      ? (/** @type {Point[]} */ raw) => {
          const all = resample(raw, detail)
          const lengths = lengthsAlong(all)
          const total = lengths[lengths.length - 1] || 1
          return tidy(
            all.map((p, i) => shake(p, step, Math.pow(timeAt(lengths[i] / total), buildUp)))
          )
        }
      : undefined
    return parts
      .filter(({ from, to }) => isWhole || to - from >= gaps.minStroke)
      .filter((p) => p.points.length > 1)
      .map((p) => ({
        ...stroke,
        closed: false,
        points: tidy(p.points),
        start: (stroke.start ?? 0) + p.from,
        whole,
        finish,
      }))
  }

  return strokes.flatMap(breakUp)
}

export { applyChaos }
