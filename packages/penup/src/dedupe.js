import { distance, readLines } from "@liamegan1/shared"
import { resolveDedupe } from "./options.js"
import { SegmentIndex } from "./segment-index.js"

/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 * @typedef {import("./index.js").DedupeOptions} DedupeOptions
 * @typedef {import("./segment-index.js").Segment} Segment
 */
/** @typedef {[from: number, to: number]} Range Two distances along a line. */

/**
 * @typedef {Object} Span Where one segment runs along another, already drawn.
 * @property {number} from Distance along the line being checked.
 * @property {number} to
 * @property {number} line The line it follows.
 * @property {number} partner The segment of that line it follows.
 * @property {number} enter How far to one side of the partner it starts.
 * @property {number} leave How far to one side it ends.
 */

// Segments at a wider angle than this are crossing, not doubled.
const SIN_WIDEST = Math.sin(Math.PI / 12)
// Partners this many segments apart still count as one stretch.
const PARTNER_STEP = 3
// Spans touch end to end, give or take a rounding error.
const TOUCHING = 1e-9

/**
 * Where low ≤ start + rate·t ≤ high.
 * @type {(start: number, rate: number, low: number, high: number) => Range}
 */
const between = (start, rate, low, high) => {
  if (Math.abs(rate) < 1e-15)
    return start >= low && start <= high ? [-Infinity, Infinity] : [1, 0]
  const a = (low - start) / rate
  const b = (high - start) / rate
  return a < b ? [a, b] : [b, a]
}

/**
 * Where a segment runs through the ink of another drawn with a round pen of radius `r`,
 * as fractions of its length. That ink is convex, so it's always one stretch.
 * @type {(a: Segment, b: Segment, r: number) => Range | null}
 */
const throughInk = (a, b, r) => {
  const ex = a.bx - a.ax
  const ey = a.by - a.ay
  const squared = ex * ex + ey * ey
  let from = Infinity
  let to = -Infinity
  // The round ends.
  for (const [px, py] of [
    [b.ax, b.ay],
    [b.bx, b.by],
  ]) {
    const dx = a.ax - px
    const dy = a.ay - py
    const half = ex * dx + ey * dy
    const inside = half * half - squared * (dx * dx + dy * dy - r * r)
    if (inside < 0) continue
    from = Math.min(from, (-half - Math.sqrt(inside)) / squared)
    to = Math.max(to, (-half + Math.sqrt(inside)) / squared)
  }
  // The straight part between them.
  const length = Math.hypot(b.bx - b.ax, b.by - b.ay)
  const ux = (b.bx - b.ax) / length
  const uy = (b.by - b.ay) / length
  const dx = a.ax - b.ax
  const dy = a.ay - b.ay
  const along = between(dx * ux + dy * uy, ex * ux + ey * uy, 0, length)
  const across = between(dy * ux - dx * uy, ey * ux - ex * uy, -r, r)
  const start = Math.max(along[0], across[0])
  const end = Math.min(along[1], across[1])
  if (start <= end) {
    from = Math.min(from, start)
    to = Math.max(to, end)
  }
  from = Math.max(0, from)
  to = Math.min(1, to)
  return from < to ? [from, to] : null
}

/**
 * Chains spans into stretches that follow one run of neighbouring segments. That tells a
 * second pass from texture: a tight wave comes near many of its own flanks in turn, but
 * only follows each for a moment.
 * @type {(spans: Span[], stepsApart: (line: number, a: number, b: number) => number, tolerance: number) => Range[]}
 */
const doubledStretches = (spans, stepsApart, tolerance) => {
  /** @type {Range[]} */
  const done = []
  /** @type {(run: Span) => void} */
  const finish = ({ from, to, enter, leave }) => {
    // One that moves from side to side is crossing at a shallow angle.
    if (Math.abs(leave - enter) <= tolerance) done.push([from, to])
  }
  /** @type {Span[]} */
  let active = []
  for (const span of [...spans].sort((a, b) => a.from - b.from)) {
    active = active.filter((run) => {
      const live = run.to >= span.from - TOUCHING
      if (!live) finish(run)
      return live
    })
    const run = active.find(
      ({ line, partner }) =>
        line === span.line && stepsApart(line, partner, span.partner) <= PARTNER_STEP
    )
    if (!run) {
      active.push({ ...span })
      continue
    }
    run.partner = span.partner
    if (span.to > run.to) {
      run.to = span.to
      run.leave = span.leave
    }
  }
  active.forEach(finish)
  return done
}

/**
 * What's left once some ranges are taken out. On a closed line, the last piece carries on
 * past the start to the first cut, so it can end beyond `total`.
 * @type {(removed: Range[], total: number, closed: boolean) => Range[]}
 */
const keptRanges = (removed, total, closed) => {
  /** @type {Range[]} */
  const cuts = []
  for (const [from, to] of [...removed].sort((a, b) => a[0] - b[0])) {
    const last = cuts[cuts.length - 1]
    if (last && from <= last[1]) last[1] = Math.max(last[1], to)
    else cuts.push([from, to])
  }
  const starts = cuts.map(([, to]) => to)
  const ends = cuts.map(([from]) => from)
  if (closed) ends.push(/** @type {number} */ (ends.shift()) + total)
  else {
    starts.unshift(0)
    ends.push(total)
  }
  return starts.map((from, i) => /** @type {Range} */ ([from, ends[i]]))
}

/**
 * The part of a line between two distances along it.
 * @type {(line: Line, offsets: Float64Array, range: Range) => Line}
 */
const slice = ({ points, closed }, offsets, [from, to]) => {
  const total = offsets[offsets.length - 1]
  const laps = closed ? [0, total] : [0]
  /** @type {(at: number) => [number, number]} */
  const pointAt = (at) => {
    const wrapped = closed && at >= total ? at - total : at
    let i = 0
    while (i < offsets.length - 2 && offsets[i + 1] <= wrapped) i++
    const a = points[i]
    const b = points[(i + 1) % points.length]
    const length = offsets[i + 1] - offsets[i]
    const t = length > 0 ? Math.min(1, Math.max(0, (wrapped - offsets[i]) / length)) : 0
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  }
  const middle = laps.flatMap((lap) =>
    points.filter((_, i) => offsets[i] + lap > from && offsets[i] + lap < to)
  )
  return { points: [pointAt(from), ...middle, pointAt(to)], closed: false }
}

/** @type {(lines: Line[], settings: {tolerance: number, minOverlap: number}) => Line[]} */
const dedupeLines = (lines, { tolerance, minOverlap }) => {
  // Ink of the same line nearer than this along it is just the line carrying on.
  const selfGap = 3 * tolerance
  const drawn = new SegmentIndex(Math.max(1, tolerance * 8))

  /** @type {(line: number, a: number, b: number) => number} */
  const stepsApart = (line, a, b) => {
    const steps = Math.abs(a - b)
    const { points, closed } = lines[line]
    return closed ? Math.min(steps, points.length - steps) : steps
  }

  return lines.flatMap((line, l) => {
    const { points, closed } = line
    const count = closed ? points.length : points.length - 1
    const offsets = new Float64Array(count + 1)
    for (let i = 0; i < count; i++)
      offsets[i + 1] = offsets[i] + distance(points[i], points[(i + 1) % points.length])
    const total = offsets[count]

    /** @type {Span[]} */
    const spans = []
    for (let i = 0; i < count; i++) {
      const [ax, ay] = points[i]
      const [bx, by] = points[(i + 1) % points.length]
      const length = offsets[i + 1] - offsets[i]
      if (length === 0) continue
      const segment = { ax, ay, bx, by, line: l, index: i, along: offsets[i] }
      const ex = bx - ax
      const ey = by - ay
      for (const other of drawn.near(segment, tolerance)) {
        const fx = other.bx - other.ax
        const fy = other.by - other.ay
        const otherLength = Math.hypot(fx, fy)
        if (Math.abs(ex * fy - ey * fx) > SIN_WIDEST * length * otherLength) continue
        const through = throughInk(segment, other, tolerance)
        if (!through) continue
        let [from, to] = through
        const dx = ax - other.ax
        const dy = ay - other.ay
        if (other.line === l) {
          // How far apart they are along the line changes evenly, so this is one range too.
          const apart = between(
            offsets[i] - other.along - (dx * fx + dy * fy) / otherLength,
            length - (ex * fx + ey * fy) / otherLength,
            selfGap,
            closed ? total - selfGap : Infinity
          )
          from = Math.max(from, apart[0])
          to = Math.min(to, apart[1])
        }
        if (from >= to) continue
        /** @type {(t: number) => number} */
        const sideAt = (t) => ((dy + t * ey) * fx - (dx + t * ex) * fy) / otherLength
        spans.push({
          from: offsets[i] + from * length,
          to: offsets[i] + to * length,
          line: other.line,
          partner: other.index,
          enter: sideAt(from),
          leave: sideAt(to),
        })
      }
      drawn.add(segment, tolerance)
    }

    const removed = doubledStretches(spans, stepsApart, tolerance).filter(
      ([from, to]) => to - from >= minOverlap
    )
    if (!removed.length) return [line]
    return keptRanges(removed, total, closed)
      .filter(([from, to]) => to - from >= tolerance)
      .map((range) => slice(line, offsets, range))
  })
}

/**
 * Removes ink drawn on top of earlier ink: repeated lines, edges that shapes share, and
 * lines that double back on themselves. Lines that only cross are never cut. A line that
 * loses a stretch comes back in pieces, which {@link join} can put together again.
 *
 * It can't tell a mistake from a line you doubled to make it darker, so leave this step out
 * if you did.
 * @param {Iterable<LineInput>} lines The first of any pair is the one that's kept.
 * @param {DedupeOptions} [options]
 * @returns {Line[]}
 * @throws {RangeError} A `RangeError` when a distance is out of range.
 * @throws {TypeError} A `TypeError` when something isn't a line, or an option isn't known.
 */
const dedupe = (lines, options) =>
  dedupeLines(readLines("lines", lines), resolveDedupe("options", options))

export { dedupe, dedupeLines }
