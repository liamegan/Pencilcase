import { segmentDistanceSq, simplifyLine } from "./contour.js"
import { frameAt, measure, pointsBetween, swing, wrapTurn } from "./measure.js"
import { checkNotNegative, checkNumber, checkPositive, fill } from "./options.js"

/**
 * @typedef {import("./measure.js").Measure} Measure
 * @typedef {import("./index.js").LineInfo} LineInfo
 * @typedef {import("./index.js").LinePoint} LinePoint
 * @typedef {import("./index.js").Placed} Placed
 * @typedef {import("./index.js").PlaceOptions} PlaceOptions
 * @typedef {import("./index.js").WarpOptions} WarpOptions
 */

// How much longer than its distance a mitred corner may be before it's cut square.
const MITRE = 4
// Most an offset curve may turn between points, in radians.
const FINE_TURN = 0.1
// Times a warped edge may be halved to follow a bend.
const MAX_SPLITS = 10

/** Where each part came from. Kept aside because it's only worked out when asked for. */
/** @type {WeakMap<Line, () => {whole: Line, start: number}>} */
const origins = new WeakMap()
/** @type {WeakMap<Line, {whole: Line, start: number}>} */
const resolved = new WeakMap()
/** @type {WeakMap<Line, Measure>} */
const measures = new WeakMap()

/** @type {(line: Line) => {whole: Line, start: number}} */
const originOf = (line) => {
  let origin = resolved.get(line)
  if (!origin) {
    origin = origins.get(line)?.() ?? { whole: line, start: 0 }
    resolved.set(line, origin)
  }
  return origin
}

/** @type {(line: Line) => Measure} */
const measureOf = (line) => {
  let m = measures.get(line)
  if (!m) {
    m = measure(line.points, line.closed)
    measures.set(line, m)
  }
  return m
}

/** @type {(v: number, decimals: number) => string} */
const round = (v, decimals) => String(+v.toFixed(decimals))

/** @type {(given: any) => Array<[number, number]>} */
const checkPoints = (given) => {
  if (!Array.isArray(given)) throw new TypeError("points must be a list of [x, y] points.")
  return given.map((p, i) => {
    if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))
      throw new TypeError(`points[${i}] must be an [x, y] pair of finite numbers.`)
    return [p[0], p[1]]
  })
}

/**
 * A line you can measure and draw along. {@link trace} returns these, and you can make
 * one from any points to use the same helpers on it.
 *
 * Positions on a line are given as a distance *along* it from its start, and a distance
 * *across* it. Across is measured along the normal, which points to the line's left as you
 * follow it: up, for something written along it. On rings, waves and spirals that's the way
 * the lines step, away from the outline they came from.
 *
 * Distances past the end of a closed line wrap round. Past either end of an open line, it
 * carries straight on.
 */
class Line {
  /**
   * @param {Array<[number, number]>} points At least two different ones. If the last
   *   repeats the first, the line is closed.
   * @param {LineInfo} [info] Whether it's closed, and any metadata to carry along.
   */
  constructor(points, info = {}) {
    const list = checkPoints(points)
    const { closed, kind, side, step, distance, depth, gap, source } = fill("info", info, {
      closed: false,
      kind: null,
      side: null,
      step: null,
      distance: null,
      depth: null,
      gap: null,
      source: null,
    })
    const [first, last] = [list[0], list[list.length - 1]]
    const repeats = list.length > 3 && Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6
    /**
     * Its points, in page units. A closed line doesn't repeat the first one.
     * @type {Array<[number, number]>}
     */
    this.points = repeats ? list.slice(0, -1) : list
    /**
     * Whether the last point joins back to the first.
     * @type {boolean}
     */
    this.closed = repeats || closed
    /**
     * What it was drawn as.
     * @type {import("./index.js").LineKind | null}
     */
    this.kind = kind
    /**
     * Which side of the shape's outline it's on.
     * @type {import("./index.js").Side | null}
     */
    this.side = side
    /**
     * Which step it belongs to, counting from 0 at the outline. A spiral has its first.
     * @type {number | null}
     */
    this.step = step
    /**
     * How far from the outline its step is.
     * @type {number | null}
     */
    this.distance = distance
    /**
     * From 0 at the outline to 1 at the last step on its side. Good for colours.
     * @type {number | null}
     */
    this.depth = depth
    /**
     * Distance on to the next step: the room there is to draw in.
     * @type {number | null}
     */
    this.gap = gap
    /**
     * A number shared by every part of the same broken line.
     * @type {number | null}
     */
    this.source = source
    if (measureOf(this).along.length < 2)
      throw new RangeError("A line needs at least two different points.")
  }

  /**
   * Its length, including the closing stretch of a closed line.
   * @type {number}
   */
  get length() {
    return measureOf(this).length
  }

  /**
   * The unbroken line this is a part of, or itself if nothing was left out. Draw along
   * this instead to carry on over gaps.
   * @type {Line}
   */
  get whole() {
    return originOf(this).whole
  }

  /**
   * How far along {@link whole} this part starts.
   * @type {number}
   */
  get start() {
    return originOf(this).start
  }

  /**
   * The position and direction at a distance along the line.
   * @param {number} along
   * @param {number} [span=0] Length of line to average the direction over. Use the width
   *   of what you're drawing to keep it steady on rough lines.
   * @returns {LinePoint}
   */
  at(along, span = 0) {
    checkNumber("along", along)
    checkNotNegative("span", span)
    const m = measureOf(this)
    const { x, y, heading, bend } = frameAt(m, along)
    let angle = heading
    let curvature = -bend
    if (span) {
      const a = frameAt(m, along - span / 2)
      const b = frameAt(m, along + span / 2)
      if (Math.hypot(b.x - a.x, b.y - a.y) > span * 1e-6) angle = Math.atan2(b.y - a.y, b.x - a.x)
      curvature = (a.heading - b.heading) / span
    }
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    return {
      x,
      y,
      along,
      tangent: [cos, sin],
      normal: [sin, -cos],
      angle: wrapTurn(angle),
      curvature,
    }
  }

  /**
   * Evenly spaced positions. Closed lines stretch the spacing slightly so it comes out
   * even all the way round, and open ones share what's left between both ends.
   * @param {number} spacing
   * @param {number} [span=0] As for {@link at}.
   * @returns {LinePoint[]}
   */
  every(spacing, span = 0) {
    checkPositive("spacing", spacing)
    const { length, closed } = this
    if (closed) {
      const count = Math.max(1, Math.round(length / spacing))
      return Array.from({ length: count }, (_, i) => this.at((i * length) / count, span))
    }
    const count = Math.floor(length / spacing + 1e-9)
    const first = (length - count * spacing) / 2
    return Array.from({ length: count + 1 }, (_, i) => this.at(first + i * spacing, span))
  }

  /**
   * Where a position on the line falls on the page. This is what {@link warp} does to
   * every point, for effects of your own.
   * @param {number} along
   * @param {number} [across=0] Distance along the normal.
   * @returns {[number, number]}
   */
  point(along, across = 0) {
    checkNumber("along", along)
    checkNumber("across", across)
    const { x, y, heading } = frameAt(measureOf(this), along)
    return [x + Math.sin(heading) * across, y - Math.cos(heading) * across]
  }

  /**
   * The closest place on the line to a point on the page.
   * @param {number} x
   * @param {number} y
   * @returns {import("./index.js").NearestPoint}
   */
  nearest(x, y) {
    checkNumber("x", x)
    checkNumber("y", y)
    return nearestWithin(measureOf(this), x, y, 0, Infinity)
  }

  /**
   * Spaces things of different widths along the line, such as letters. Each comes with a
   * `transform` for drawing it upright on the line, centred on its own x = 0 and with its
   * base at y = 0. For SVG text, that means `text-anchor="middle"`.
   *
   * Whatever doesn't fit is left out.
   * @param {number[]} widths
   * @param {PlaceOptions} [options]
   * @returns {Placed[]}
   */
  place(widths, options) {
    const { gap, align, from, across, maxTurn, repeat } = fill("options", options, {
      gap: 0,
      align: /** @type {"start" | "center" | "end" | "justify"} */ ("start"),
      from: 0,
      across: 0,
      maxTurn: 2 * Math.PI,
      repeat: false,
    })
    if (!Array.isArray(widths)) throw new TypeError("widths must be a list of numbers.")
    widths.forEach((w, i) => checkNotNegative(`widths[${i}]`, w))
    checkNumber("gap", gap)
    checkNumber("from", from)
    checkNumber("across", across)
    checkNumber("maxTurn", maxTurn, (v) => v >= 0 && v <= 2 * Math.PI, "from 0 to 2π")
    if (!["start", "center", "end", "justify"].includes(align))
      throw new RangeError(`align must be start, center, end or justify, not ${String(align)}.`)
    if (!widths.length) return []

    const m = measureOf(this)
    const { length, closed } = m
    const room = closed ? length : length - from
    const slack = length * 1e-9
    // On a closed line the last item has the first one next to it.
    const gapsFor = (/** @type {number} */ count) => (closed ? count : count - 1)

    const items = widths.map((width, index) => ({ width, index }))
    if (repeat) {
      const lap = widths.reduce((sum, w) => sum + w + gap, 0)
      if (lap <= 0) throw new RangeError("repeat needs widths and a gap that add up to more than 0.")
      items.length = 0
      let used = 0
      for (let i = 0; ; i++) {
        const index = i % widths.length
        const next = used + widths[index]
        if (next + gap * gapsFor(i + 1) > room + slack) break
        // Items with no width or gap between them would never fill the line.
        if (items.length > 1e6) break
        items.push({ width: widths[index], index })
        used = next
      }
      if (!items.length) return []
    }

    const total = items.reduce((sum, { width }) => sum + width, 0)
    const gapCount = gapsFor(items.length)
    const spacing = align === "justify" && gapCount > 0 ? (room - total) / gapCount : gap
    const spare = room - total - spacing * (items.length - 1)
    const lead = align === "center" ? spare / 2 : align === "end" ? spare : 0

    /** @type {Placed[]} */
    const placed = []
    let at = from + lead
    for (const { width, index } of items) {
      // Move on until it's clear of any bend that's too tight.
      const nudge = Math.max(width, length / 500) / 8
      while (maxTurn < 2 * Math.PI && at + width <= from + room + slack && swing(m, at, at + width) > maxTurn) {
        at += nudge
      }
      if (at + width > from + room + slack) break
      if (closed || at >= -slack) {
        const middle = this.at(at + width / 2, width)
        const [x, y] = [middle.x + middle.normal[0] * across, middle.y + middle.normal[1] * across]
        placed.push({
          ...middle,
          x,
          y,
          index,
          width,
          transform: `translate(${round(x, 3)} ${round(y, 3)}) rotate(${round((middle.angle * 180) / Math.PI, 3)})`,
        })
      }
      at += width + spacing
    }
    return placed
  }

  /**
   * Bends flat artwork to follow the line. Its x axis runs along the line and its y axis
   * across it, with y = 0 on the line and negative y above, as in SVG text. Straight edges
   * get extra points where they need to curve.
   * @param {Array<Array<[number, number]>>} artwork Lists of points.
   * @param {WarpOptions} [options]
   * @returns {Array<Array<[number, number]>>}
   */
  warp(artwork, options) {
    const { along, across, scale, closed, tolerance } = fill("options", options, {
      along: 0,
      across: 0,
      scale: 1,
      closed: false,
      tolerance: 0.05,
    })
    checkNumber("along", along)
    checkNumber("across", across)
    checkPositive("scale", scale)
    checkPositive("tolerance", tolerance)
    if (!Array.isArray(artwork)) throw new TypeError("artwork must be a list of lines.")

    const m = measureOf(this)
    const nudge = m.length * 1e-7
    /** @type {(u: number, v: number) => [number, number]} */
    const map = (u, v) => {
      const { x, y, heading } = frameAt(m, u)
      return [x + Math.sin(heading) * v, y - Math.cos(heading) * v]
    }

    return artwork.map((given) => {
      const flat = checkPoints(given).map(([x, y]) => [along + x * scale, across - y * scale])
      if (flat.length < 2) return flat.map(([u, v]) => map(u, v))
      if (closed) flat.push(flat[0])

      /** @type {Array<[number, number]>} */
      const out = [map(flat[0][0], flat[0][1])]
      /** @type {(a: number[], b: number[], from: [number, number], depth: number) => void} */
      const bend = (a, b, from, depth) => {
        const to = map(b[0], b[1])
        const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const p = map(middle[0], middle[1])
        const stray = segmentDistanceSq(p[0], p[1], from[0], from[1], to[0], to[1])
        if (depth < MAX_SPLITS && stray > tolerance * tolerance) {
          bend(a, middle, from, depth + 1)
          bend(middle, b, p, depth + 1)
        } else out.push(to)
      }
      for (let i = 1; i < flat.length; i++) {
        const a = flat[i - 1]
        const b = flat[i]
        const stops = [a]
        // The line only changes how it bends at its points, so stop at each one.
        if (a[0] !== b[0]) {
          const between = pointsBetween(m, Math.min(a[0], b[0]), Math.max(a[0], b[0]))
          if (b[0] < a[0]) between.reverse()
          const way = b[0] > a[0] ? nudge : -nudge
          for (const { distance } of between) {
            for (const u of [distance - way, distance + way]) {
              stops.push([u, a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0])])
            }
          }
        }
        stops.push(b)
        for (let k = 1; k < stops.length; k++) bend(stops[k - 1], stops[k], out[out.length - 1], 0)
      }
      if (closed) out.pop()
      return simplifyLine(out, tolerance / 10)
    })
  }

  /**
   * Part of the line, as a line of its own. On a closed line it may run past the end and
   * round again.
   * @param {number} from
   * @param {number} to
   * @returns {Line | null} Null if there's nothing between them.
   */
  slice(from, to) {
    checkNumber("from", from)
    checkNumber("to", to)
    const m = measureOf(this)
    const a = m.closed ? from : Math.max(0, from)
    const b = m.closed ? Math.min(to, from + m.length) : Math.min(m.length, to)
    if (b - a <= m.length * 1e-9) return null
    const ends = [frameAt(m, a), frameAt(m, b)]
    const inner = pointsBetween(m, a, b).map(({ index }) => m.points[index])
    const part = this.#copy([[ends[0].x, ends[0].y], ...inner, [ends[1].x, ends[1].y]], false)
    origins.set(part, () => {
      const { whole, start } = originOf(this)
      return { whole, start: whole.closed ? modulo(start + a, whole.length) : start + a }
    })
    return part
  }

  /**
   * A line running alongside this one. Where a bend is too tight for it, the loops it
   * would make are cut out.
   * @param {number} across Distance along the normal. Negative for the other side.
   * @returns {Line | null} Null if it has nowhere to go, such as inside a small ring.
   */
  offset(across) {
    checkNumber("across", across)
    const m = measureOf(this)
    const { points, starts, ends, winding, closed } = m
    const count = points.length
    /** @type {Array<[number, number]>} */
    const moved = []
    /** @type {(i: number, heading: number, length?: number) => void} */
    const add = (i, heading, length = across) => {
      moved.push([
        points[i][0] + Math.sin(heading) * length,
        points[i][1] - Math.cos(heading) * length,
      ])
    }
    for (let i = 0; i < (closed ? count - 1 : count); i++) {
      if (!closed && i === 0) add(0, starts[0])
      else if (!closed && i === count - 1) add(i, ends[i - 1])
      else {
        const before = i ? ends[i - 1] : ends[count - 2] - winding
        const after = starts[i]
        const stretch = 1 / Math.cos((after - before) / 2)
        if (stretch > 0 && stretch < MITRE) add(i, (before + after) / 2, across * stretch)
        else {
          add(i, before)
          add(i, after)
        }
      }
      if (i === count - 1) break
      // Moving out from a curve spreads its points, so add more to keep it round.
      const extra = Math.ceil(Math.abs(ends[i] - starts[i]) / FINE_TURN)
      for (let k = 1; k < extra; k++) {
        const along = m.along[i] + ((m.along[i + 1] - m.along[i]) * k) / extra
        moved.push(this.point(along, across))
      }
    }
    // Anything closer than it should be has crossed over at a tight bend.
    const nearest = Math.abs(across) * (1 - 1e-3) - m.length * 1e-7
    const isClear = moved.map(([x, y]) => {
      for (let k = 1; nearest > 0 && k < count; k++) {
        const [ax, ay] = points[k - 1]
        const [bx, by] = points[k]
        if (segmentDistanceSq(x, y, ax, ay, bx, by) < nearest * nearest) return false
      }
      return true
    })
    const kept = joinClear(moved, isClear, closed)
    const distinct = kept.some(([x, y]) => Math.hypot(x - kept[0][0], y - kept[0][1]) > 1e-6)
    return distinct && (!closed || kept.length > 2) ? this.#copy(kept, closed) : null
  }

  /**
   * The same line run the other way, so things drawn along it face the other side. Use it
   * to stop text reading upside down.
   * @returns {Line}
   */
  reversed() {
    const [first, ...rest] = this.points
    // A closed line keeps its starting point.
    const points = this.closed ? [first, ...rest.reverse()] : [...rest.reverse(), first]
    const line = this.#copy(points, this.closed)
    if (originOf(this).whole === this) return line
    origins.set(line, () => {
      const { whole, start } = originOf(this)
      const back = whole.reversed()
      const from = whole.length - start - this.length
      return { whole: back, start: whole.closed ? modulo(from, whole.length) : from }
    })
    return line
  }

  /**
   * SVG path data.
   * @param {number} [decimals=2]
   * @returns {string}
   */
  path(decimals = 2) {
    const points = this.points.map(([x, y]) => `${round(x, decimals)} ${round(y, decimals)}`)
    return `M${points.join("L")}${this.closed ? "Z" : ""}`
  }

  /** @type {(points: Array<[number, number]>, closed: boolean) => Line} */
  #copy(points, closed) {
    const { kind, side, step, distance, depth, gap, source } = this
    return new Line(points, { closed, kind, side, step, distance, depth, gap, source })
  }
}

/**
 * Where two segments cross.
 * @type {(a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => [number, number] | null}
 */
const crossingOf = ([ax, ay], [bx, by], [cx, cy], [dx, dy]) => {
  const [ux, uy, vx, vy] = [bx - ax, by - ay, dx - cx, dy - cy]
  const det = ux * vy - uy * vx
  if (!det) return null
  const t = ((cx - ax) * vy - (cy - ay) * vx) / det
  const s = ((cx - ax) * uy - (cy - ay) * ux) / det
  return t >= 0 && t <= 1 && s >= 0 && s <= 1 ? [ax + ux * t, ay + uy * t] : null
}

/**
 * Drops the points that aren't clear, joining each side of a gap where the two cross.
 * @type {(points: Array<[number, number]>, isClear: boolean[], closed: boolean) => Array<[number, number]>}
 */
const joinClear = (points, isClear, closed) => {
  const first = isClear.indexOf(true)
  if (first < 0) return []
  const count = points.length
  /** @type {(i: number) => [number, number]} */
  const at = (i) => points[i % count]
  const out = [points[first]]
  const end = closed ? first + count : count
  let last = first
  for (let i = first + 1; i <= end; i++) {
    if (i === count && !closed) break
    if (!isClear[i % count]) continue
    if (i > last + 1) {
      // Search outward from both sides of the gap, for the crossing nearest to them.
      let found = null
      for (let a = last; a < i && !found; a++) {
        for (let b = i - 1; b > a && !found; b--) found = crossingOf(at(a), at(a + 1), at(b), at(b + 1))
      }
      if (found) out.push(found)
    }
    if (i < first + count) out.push(at(i))
    last = i
  }
  return out
}

/** @type {(v: number, m: number) => number} */
const modulo = (v, m) => ((v % m) + m) % m

/**
 * The closest place on a line to a point, among segments near a stretch of it.
 * @type {(m: Measure, x: number, y: number, middle: number, reach: number) => {x: number, y: number, along: number, across: number}}
 */
const nearestWithin = (m, x, y, middle, reach) => {
  const { points, along, length, closed } = m
  let best = Infinity
  let found = { x: points[0][0], y: points[0][1], along: 0, across: 0 }
  for (let k = 0; k + 1 < points.length; k++) {
    if (reach !== Infinity) {
      let away = Math.max(along[k] - middle, middle - along[k + 1], 0)
      if (closed) away = Math.min(away, length - Math.abs((along[k] + along[k + 1]) / 2 - middle))
      if (away > reach) continue
    }
    const [ax, ay] = points[k]
    const dx = points[k + 1][0] - ax
    const dy = points[k + 1][1] - ay
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    const px = ax + dx * t
    const py = ay + dy * t
    const d = Math.hypot(x - px, y - py)
    if (d >= best) continue
    best = d
    found = { x: px, y: py, along: along[k] + (along[k + 1] - along[k]) * t, across: d }
  }
  const { heading } = frameAt(m, found.along)
  const side = (x - found.x) * Math.sin(heading) - (y - found.y) * Math.cos(heading)
  if (side < 0) found.across = -found.across
  if (closed && found.along >= length) found.along -= length
  return found
}

/**
 * Turns a finished stroke into a line.
 * @type {(stroke: import("./rings.js").Stroke, source: number) => Line}
 */
const lineFrom = (stroke, source) => {
  const { points, closed, kind, side, step, distance, depth, gap, whole, start = 0, finish } = stroke
  const info = { kind, side, step, distance, depth, gap, source }
  const line = new Line(points, { ...info, closed })
  if (whole) {
    origins.set(line, () => {
      const raw = measure(whole.points, whole.closed)
      const ring = whole.closed ? [...whole.points, whole.points[0]] : whole.points
      const full = new Line(finish ? finish(ring) : whole.points, { ...info, closed: whole.closed })
      const total = full.length
      const wrapped = whole.closed ? modulo(start, raw.length) : start
      if (!finish) return { whole: full, start: wrapped }
      // Wobbling changes lengths, so look for the start near where it ought to be.
      const [x, y] = line.points[0]
      const near = nearestWithin(measureOf(full), x, y, (wrapped / raw.length) * total, total / 20)
      return { whole: full, start: near.along }
    })
  }
  return line
}

export { Line, lineFrom }
