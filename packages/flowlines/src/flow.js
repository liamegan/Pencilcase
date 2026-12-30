import {
  Edges,
  checkNotNegative,
  checkNumber,
  checkPoint,
  checkPositive,
  fill,
  lengthOf,
  readShape,
  simplifyLine,
  simplifyLoop,
} from "@liamegan1/shared"
import { checkFunction } from "./fields.js"
import { PointGrid } from "./point-grid.js"

/**
 * @typedef {import("./index.js").Field} Field
 * @typedef {import("./index.js").FlowOptions} FlowOptions
 * @typedef {import("./index.js").Line} Line
 * @typedef {[number, number]} Point
 * @typedef {"edge" | "crowded" | "still" | "length" | "closed"} Stop Why a line ended.
 * @typedef {{points: Point[], stops: [Stop, Stop], closed: boolean}} Traced
 */

// Lines are followed in steps of this share of the spacing, but never more than this share
// of the shape's size, so that they stay smooth when the spacing is wide.
const STEP = 1 / 4
const LONGEST_STEP = 1 / 300
const MAX_STEPS = 200000
// How far simplifying may move a line, and how far a loop may miss its own start and still
// be closed, as shares of the spacing. Neither can be seen.
const SIMPLIFY = 0.01
const MISS = 0.05
// Where to look for the smallest spacing, along each side of the shape.
const SAMPLES = 48

/** @type {(value: unknown) => (x: number, y: number) => number} */
const readSpacing = (value) => {
  if (typeof value === "number") {
    checkPositive("spacing", value)
    return () => value
  }
  if (typeof value !== "function") throw new TypeError("spacing must be a number, or a function of x and y.")
  return (x, y) => {
    const spacing = value(x, y)
    return spacing > 0 ? spacing : Infinity
  }
}

/**
 * Fills a shape with evenly spaced lines that follow a field. Each line grows both ways
 * until it leaves the shape, comes too near another line, or reaches a point where the
 * field has no direction. The same input always gives the same lines.
 *
 * This is Jobard and Lefer's method, from "Creating evenly-spaced streamlines of arbitrary
 * density" (1997).
 * @param {Field} field
 * @param {FlowOptions} options
 * @returns {Line[]} Each running the way the field points.
 * @throws {RangeError} A `RangeError` when an option is out of range.
 * @throws {TypeError} A `TypeError` when something isn't a field or a shape, or an option isn't known.
 */
const flow = (field, options) => {
  checkFunction("field", field)
  const { closest, maxLength, seeds, stopAt } = fill(
    "options",
    options,
    {
      closest: 0.5,
      maxLength: Infinity,
      seeds: /** @type {any} */ (null),
      stopAt: /** @type {FlowOptions["stopAt"] | null} */ (null),
    },
    ["shape", "spacing", "minLength"]
  )
  const { minLength } = options ?? {}
  const edges = new Edges(readShape(options?.shape))
  const spacingAt = readSpacing(options.spacing)
  checkNumber("closest", closest, (v) => v > 0 && v <= 1, "above 0, up to 1")
  if (maxLength !== Infinity) checkPositive("maxLength", maxLength)
  if (minLength !== undefined) checkNotNegative("minLength", minLength)
  if (stopAt) checkFunction("stopAt", stopAt)
  /** @type {Point[] | null} */
  const starts = seeds && [...seeds].map((/** @type {unknown} */ seed, i) => checkPoint(`seeds[${i}]`, seed))

  const { bounds } = edges
  if (!bounds) return []
  const { x0, y0, x1, y1 } = bounds
  const sample = field((x0 + x1) / 2, (y0 + y1) / 2)
  if (typeof sample?.[0] !== "number")
    throw new TypeError("field must return a direction, as [dx, dy]. Wrap a function that returns a number in angles(), curl() or slope().")

  let smallest = Infinity
  for (let i = 0; i <= SAMPLES; i++)
    for (let j = 0; j <= SAMPLES; j++)
      smallest = Math.min(smallest, spacingAt(x0 + ((x1 - x0) * i) / SAMPLES, y0 + ((y1 - y0) * j) / SAMPLES))
  if (smallest === Infinity) return []

  const longest = Math.max(x1 - x0, y1 - y0) * LONGEST_STEP
  const grid = new PointGrid(bounds, smallest)
  /** @type {Traced[]} */
  const lines = []

  /** The field's direction, as a unit vector times `sign`, or null where it has none. @type {(x: number, y: number, sign: number) => Point | null} */
  const directionAt = (x, y, sign) => {
    const [dx, dy] = field(x, y)
    const length = Math.hypot(dx, dy)
    return length > 1e-12 && length < Infinity ? [(sign * dx) / length, (sign * dy) / length] : null
  }

  /** One step along the field, by the fourth-order Runge-Kutta method. @type {(x: number, y: number, h: number, sign: number) => Point | null} */
  const stepFrom = (x, y, h, sign) => {
    const a = directionAt(x, y, sign)
    const b = a && directionAt(x + (h / 2) * a[0], y + (h / 2) * a[1], sign)
    const c = b && directionAt(x + (h / 2) * b[0], y + (h / 2) * b[1], sign)
    const d = c && directionAt(x + h * c[0], y + h * c[1], sign)
    if (!a || !b || !c || !d) return null
    return [
      x + (h / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]),
      y + (h / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]),
    ]
  }

  /** Where a step leaves the shape, as a share of it, or 1 if it doesn't. @type {(from: Point, to: Point) => number} */
  const exitOf = (from, to) => {
    if (from[0] === to[0] && from[1] === to[1]) return 1
    const cuts = edges.cuts(from, to)
    for (let i = 1; i < cuts.length; i++) {
      const middle = (cuts[i - 1] + cuts[i]) / 2
      if (!edges.contains(from[0] + (to[0] - from[0]) * middle, from[1] + (to[1] - from[1]) * middle))
        return cuts[i - 1]
    }
    return 1
  }

  /** @type {(from: Point, to: Point) => boolean} */
  const isClear = (from, to) => exitOf(from, to) === 1 && !stopAt?.(to[0], to[1])

  /**
   * Carries a line on to its own start, if that's where it's about to arrive.
   * @type {(x: number, y: number, h: number, seed: Point, id: number, spacing: number) => Point[] | null}
   */
  const closeUp = (x, y, h, seed, id, spacing) => {
    const [sx, sy] = seed
    if (Math.hypot(sx - x, sy - y) > spacing + h) return null
    /** @type {Point[]} */
    const points = []
    /** @type {Point} */
    let from = [x, y]
    for (let left = spacing * 2; left > 0; left -= h) {
      const [rx, ry] = [sx - from[0], sy - from[1]]
      const to = stepFrom(from[0], from[1], h, 1)
      if (!to || !isClear(from, to)) return null
      const [dx, dy] = [(to[0] - from[0]) / h, (to[1] - from[1]) / h]
      const ahead = rx * dx + ry * dy
      if (ahead >= 0 && ahead <= h) return Math.abs(rx * dy - ry * dx) < spacing * MISS ? points : null
      // Its own points can't be in the way, as it's about to join them.
      if (grid.near(to[0], to[1], closest * spacing, id, 0, Infinity) >= 0) return null
      points.push(to)
      from = to
    }
    return null
  }

  /**
   * Follows the field one way from a seed. Points go into the grid as they're made.
   * @type {(seed: Point, sign: number, id: number, room: number) => {points: Point[], stop: Stop, length: number}}
   */
  const follow = (seed, sign, id, room) => {
    /** @type {Point[]} */
    const points = []
    let from = seed
    let before = seed
    let length = 0
    /** @type {(stop: Stop) => {points: Point[], stop: Stop, length: number}} */
    const end = (stop) => ({ points, stop, length })
    for (let i = 0; i < MAX_STEPS; i++) {
      const [x, y] = from
      const spacing = spacingAt(x, y)
      if (spacing === Infinity) return end("still")
      const h = Math.min(spacing * STEP, longest, room - length)
      if (h < 1e-9 * spacing) return end("length")
      let to = stepFrom(x, y, h, sign)
      if (!to) return end("still")
      // Turning back, or hardly moving, means it has reached a point that the field runs
      // into or away from, and would only jitter about there.
      const turned = i > 0 && (to[0] - x) * (x - before[0]) + (to[1] - y) * (y - before[1]) < 0
      if (turned || Math.hypot(to[0] - x, to[1] - y) < h / 4) return end("still")

      let share = exitOf(from, to)
      if (stopAt?.(x + (to[0] - x) * share, y + (to[1] - y) * share)) {
        let [low, high] = [0, share]
        for (let k = 0; k < 7; k++) {
          const middle = (low + high) / 2
          if (stopAt(x + (to[0] - x) * middle, y + (to[1] - y) * middle)) high = middle
          else low = middle
        }
        share = low
      }
      if (share < 1) to = [x + (to[0] - x) * share, y + (to[1] - y) * share]

      const moved = Math.hypot(to[0] - x, to[1] - y)
      const there = spacingAt(to[0], to[1])
      const reach = closest * (there < Infinity ? there : spacing)
      const other = grid.near(to[0], to[1], reach, id, sign * (length + moved), 2 * spacing)
      if (other >= 0) {
        const rest = other === id && sign > 0 && maxLength === Infinity ? closeUp(x, y, h, seed, id, spacing) : null
        if (!rest) return end("crowded")
        for (const point of rest) grid.add(point[0], point[1], id, length)
        points.push(...rest)
        return end("closed")
      }
      if (moved > 0) {
        length += moved
        before = from
        from = to
        points.push(to)
        grid.add(to[0], to[1], id, sign * length)
      }
      if (share < 1) return end("edge")
    }
    return end("length")
  }

  /** Grows a line both ways from a seed, and keeps it if it's long enough. @type {(seed: Point) => boolean} */
  const grow = (seed) => {
    const id = lines.length
    grid.add(seed[0], seed[1], id, 0)
    const ahead = follow(seed, 1, id, maxLength)
    const closed = ahead.stop === "closed"
    const behind = closed ? null : follow(seed, -1, id, maxLength - ahead.length)
    const points = [...(behind?.points.reverse() ?? []), seed, ...ahead.points]
    lines.push({ points, stops: [behind?.stop ?? "closed", ahead.stop], closed })
    if (points.length > 1 && lengthOf(points) >= (minLength ?? spacingAt(...seed))) return true
    grid.drop(id)
    return false
  }

  /** @type {(x: number, y: number) => boolean} */
  const hasRoom = (x, y) => {
    const spacing = spacingAt(x, y)
    if (spacing === Infinity || !edges.contains(x, y) || stopAt?.(x, y)) return false
    // Just under, so that rounding errors can't leave out a line that fits exactly.
    return grid.near(x, y, spacing * 0.999) < 0
  }

  /** Starts new lines either side of one, and after the ends of a dash. @type {(line: Traced) => void} */
  const spread = ({ points, stops }) => {
    const last = points.length - 1
    let along = 0
    let next = 0
    for (let i = 0; i <= last; i++) {
      const [x, y] = points[i]
      if (i > 0) along += Math.hypot(x - points[i - 1][0], y - points[i - 1][1])
      if (along < next) continue
      const spacing = spacingAt(x, y)
      if (spacing === Infinity) continue
      next = along + spacing / 2
      const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(last, i + 1)]]
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (!length) continue
      const [dx, dy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
      for (const side of [1, -1]) {
        // Keep the distance that's needed there, if it's wider than here.
        const there = spacingAt(x - side * dy * spacing, y + side * dx * spacing)
        const away = side * (there < Infinity ? Math.max(spacing, there) : spacing)
        if (hasRoom(x - dy * away, y + dx * away)) grow([x - dy * away, y + dx * away])
      }
    }
    for (const [stop, end, inner] of /** @type {Array<[Stop, number, number]>} */ ([
      [stops[0], 0, 1],
      [stops[1], last, last - 1],
    ])) {
      if (stop !== "length") continue
      const [[x, y], [ix, iy]] = [points[end], points[inner]]
      const share = spacingAt(x, y) / Math.hypot(x - ix, y - iy)
      const [nx, ny] = [x + (x - ix) * share, y + (y - iy) * share]
      if (hasRoom(nx, ny)) grow([nx, ny])
    }
  }

  let done = 0
  /** @type {(seed: Point) => void} */
  const start = (seed) => {
    if (!hasRoom(...seed) || !grow(seed)) return
    // Lines are added while this runs, and each of them needs neighbours too.
    for (; done < lines.length; done++) if (grid.has(done)) spread(lines[done])
  }
  for (const seed of starts ?? [/** @type {Point} */ ([(x0 + x1) / 2, (y0 + y1) / 2])]) start(seed)
  // Look for anywhere the lines didn't reach, such as separate parts of the shape.
  for (let y = y0 + smallest / 2; y < y1; y += smallest)
    for (let x = x0 + smallest / 2; x < x1; x += smallest) start([x, y])

  return lines
    .filter((_, id) => grid.has(id))
    .map(({ points, closed }) => ({
      points: (closed ? simplifyLoop : simplifyLine)(points, smallest * SIMPLIFY),
      closed,
    }))
}

export { flow }
