/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 */

/** @type {(value: any) => boolean} */
const isPoint = (value) =>
  Array.isArray(value) && Number.isFinite(value[0]) && Number.isFinite(value[1])

/** @type {(a: readonly number[], b: readonly number[]) => boolean} */
const same = (a, b) => a[0] === b[0] && a[1] === b[1]

/** @type {(a: readonly number[], b: readonly number[]) => number} */
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])

/**
 * Copies lines into plain ones, so later steps can share points without touching what
 * was passed in. Lines with fewer than two points draw nothing, and are dropped.
 * @param {string} name Used in messages.
 * @param {Iterable<LineInput>} lines
 * @returns {Line[]}
 * @throws {TypeError}
 */
const readLines = (name, lines) => {
  if (typeof lines === "string" || typeof (/** @type {any} */ (lines)?.[Symbol.iterator]) !== "function")
    throw new TypeError(`${name} must be a list of lines.`)
  /** @type {Line[]} */
  const out = []
  let i = 0
  for (const line of lines) {
    const label = `${name}[${i++}]`
    if (typeof line === "string")
      throw new TypeError(`${label} is a string. Lines need points: with SVGriddle, use strokeLines() rather than strokes().`)
    const given = /** @type {any} */ (line)
    const list = Array.isArray(given) ? given : given?.points
    if (!Array.isArray(list))
      throw new TypeError(`${label} must be a list of points, or an object with points.`)
    const wrong = list.findIndex((point) => !isPoint(point))
    if (wrong >= 0)
      throw new TypeError(`${label} has a point that isn't [x, y] with finite numbers, at ${wrong}.`)
    /** @type {Array<[number, number]>} */
    const points = list.map(([x, y]) => [x, y])
    let closed = !Array.isArray(given) && !!given.closed
    // Some libraries repeat the first point of a closed line.
    while (closed && points.length > 1 && same(points[0], points[points.length - 1])) points.pop()
    if (closed && points.length === 1) points.push([...points[0]])
    if (points.length < 3) closed = false
    if (points.length > 1) out.push({ points, closed })
  }
  return out
}

/** @type {(line: Line) => number} */
const lengthOf = ({ points, closed }) => {
  let total = closed ? distance(points[points.length - 1], points[0]) : 0
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1], points[i])
  return total
}

/** @type {(line: Line) => [number, number]} */
const startOf = ({ points }) => points[0]

/**
 * Where the pen is after drawing a line.
 * @type {(line: Line) => [number, number]}
 */
const endOf = ({ points, closed }) => points[closed ? 0 : points.length - 1]

export { distance, endOf, lengthOf, readLines, same, startOf }
