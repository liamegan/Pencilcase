import { Edges } from "./edges.js"
import { lengthOf, readLines, readShape } from "./lines.js"
import { checkNotNegative, fill } from "./options.js"

/**
 * @typedef {import("./index.js").ClipOptions} ClipOptions
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 * @typedef {import("./index.js").Shape} Shape
 */

/** @type {(a: readonly number[], b: readonly number[], t: number) => [number, number]} */
const between = ([ax, ay], [bx, by], t) => {
  if (t === 0) return [ax, ay]
  if (t === 1) return [bx, by]
  return [ax + (bx - ax) * t, ay + (by - ay) * t]
}

/**
 * The parts of a line on one side of a shape's edge. A line that's all on that side is
 * returned as it is.
 * @type {(line: Line, edges: Edges, inside: boolean, minLength: number) => Line[]}
 */
const cutLine = (line, edges, inside, minLength) => {
  const { points, closed } = line
  const around = closed ? [...points, points[0]] : points
  /** @type {import("./lines.js").Loop[]} */
  const pieces = []
  /** @type {import("./lines.js").Loop | null} */
  let piece = null
  let startKept = false
  let first = true
  let whole = true

  for (let i = 1; i < around.length; i++) {
    const [a, b] = [around[i - 1], around[i]]
    if (a[0] === b[0] && a[1] === b[1]) continue
    const cuts = edges.cuts(a, b)
    // Where the part being kept ends. It's only added once it does, so a crossing that
    // changes nothing leaves no point behind.
    let end = 0
    for (let k = 1; k < cuts.length; k++) {
      const middle = between(a, b, (cuts[k - 1] + cuts[k]) / 2)
      const keep = edges.contains(middle[0], middle[1]) === inside
      if (first) startKept = keep
      first = false
      if (keep) {
        if (!piece) pieces.push((piece = [between(a, b, cuts[k - 1])]))
        end = cuts[k]
      } else {
        if (piece && end) piece.push(between(a, b, end))
        piece = null
        end = 0
        whole = false
      }
    }
    if (piece && end) piece.push(between(a, b, end))
  }

  if (whole) return first ? [] : [line]
  // A closed line that was being kept at its start was cut there too, so join it back up.
  if (closed && startKept && piece && pieces.length > 1) {
    const last = /** @type {import("./lines.js").Loop} */ (pieces.pop())
    pieces[0] = [...last, ...pieces[0].slice(1)]
  }
  // Lines that only touch a corner can leave specks behind.
  const least = Math.max(minLength, edges.slack * 8)
  return pieces
    .filter((points) => lengthOf(points) >= least)
    .map((points) => ({ points, closed: false }))
}

/**
 * Cuts lines where they cross the edge of a shape, and keeps the parts inside it or
 * outside it. What you pass in isn't changed.
 * @param {Iterable<LineInput>} lines
 * @param {Shape} shape
 * @param {ClipOptions} [options]
 * @returns {Line[]} In the order you gave them.
 * @throws {RangeError} A `RangeError` when an option is out of range.
 * @throws {TypeError} A `TypeError` when something isn't a line or a shape, or an option isn't known.
 */
const clip = (lines, shape, options) => {
  const { keep, minLength } = fill("options", options, { keep: "inside", minLength: 0.2 })
  if (keep !== "inside" && keep !== "outside")
    throw new RangeError(`keep must be "inside" or "outside", not ${String(keep)}.`)
  checkNotNegative("minLength", minLength)
  const given = readLines(lines)
  const edges = new Edges(readShape(shape))
  return given.flatMap((line) => cutLine(line, edges, keep === "inside", minLength))
}

export { clip, cutLine }
