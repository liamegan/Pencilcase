/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {[number, number]} Point
 */

const TOKENS = /([a-zA-Z])|([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g

/** How many numbers each command takes. @type {Record<string, number>} */
const COUNTS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, Z: 0 }

/** @type {(a: Point, b: Point, t: number) => Point} */
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/**
 * Adds a curve to a line as short straight ones, leaving out its first point.
 * @type {(points: Point[], curve: [Point, Point, Point, Point], flatness: number) => void}
 */
const addCurve = (points, [a, b, c, d], flatness) => {
  const bend = Math.max(
    Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1]),
    Math.hypot(b[0] - 2 * c[0] + d[0], b[1] - 2 * c[1] + d[1])
  )
  // A chord strays from its curve by at most an eighth of the second derivative times its
  // step squared, and a cubic's second derivative is at most six times this bend.
  const count = Math.max(1, Math.ceil(Math.sqrt((6 * bend) / (8 * flatness))))
  for (let i = 1; i < count; i++) {
    const t = i / count
    const u = 1 - t
    const [p, q, r, s] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
    points.push([p * a[0] + q * b[0] + r * c[0] + s * d[0], p * a[1] + q * b[1] + r * c[1] + s * d[1]])
  }
  points.push(d)
}

/**
 * Turns SVG path data into lines. It reads everything but arcs.
 * @param {string} path
 * @param {number} flatness
 * @returns {Line[]}
 * @throws {TypeError}
 */
const linesFromPath = (path, flatness) => {
  const tokens = [...path.matchAll(TOKENS)]
  /** @type {Line[]} */
  const lines = []
  /** @type {Point[]} */
  let points = []
  /** @type {Point} */
  let start = [0, 0]
  /** @type {Point} */
  let pen = [0, 0]
  /** The last curve's second handle, which a smooth curve mirrors. @type {Point | null} */
  let handle = null
  let last = ""
  let command = ""

  const finish = (closed = false) => {
    const [first, end] = [points[0], points[points.length - 1]]
    if (closed && points.length > 1 && first[0] === end[0] && first[1] === end[1]) points.pop()
    if (points.length > 1) lines.push({ points, closed: closed && points.length > 2 })
    points = []
  }

  for (let i = 0; i < tokens.length; ) {
    if (tokens[i][1]) command = tokens[i++][1]
    // Numbers that carry on after a move are lines.
    else if (last === "M") command = command === "m" ? "l" : "L"
    const kind = command.toUpperCase()
    const count = COUNTS[kind]
    const args = tokens.slice(i, i + count).map(([, , number]) => Number(number))
    if (count === undefined || args.length < count || args.some(Number.isNaN) || (!count && last === "Z"))
      throw new TypeError(`Can't read the path "${path.slice(0, 40)}" at "${command}".`)
    i += count
    const [ox, oy] = command === kind ? [0, 0] : pen
    /** @type {(k: number) => Point} */
    const point = (k) => [ox + args[k], oy + args[k + 1]]
    /** @type {Point} */
    const mirrored = handle ? [2 * pen[0] - handle[0], 2 * pen[1] - handle[1]] : pen

    if (kind === "M") {
      finish()
      start = pen = point(0)
    } else if (kind === "Z") {
      finish(true)
      pen = start
    } else {
      if (!points.length) points.push(pen)
      /** @type {Point} */
      let end
      /** @type {Point | null} */
      let next = null
      if (kind === "H") end = [ox + args[0], pen[1]]
      else if (kind === "V") end = [pen[0], oy + args[0]]
      else end = point(count - 2)
      if (kind === "C" || kind === "S") {
        // Only another cubic curve's handle can be mirrored.
        const first = kind === "C" ? point(0) : "CS".includes(last) ? mirrored : pen
        next = point(count - 4)
        addCurve(points, [pen, first, next, end], flatness)
      } else if (kind === "Q" || kind === "T") {
        next = kind === "Q" ? point(0) : "QT".includes(last) ? mirrored : pen
        addCurve(points, [pen, between(pen, next, 2 / 3), between(end, next, 2 / 3), end], flatness)
      } else points.push(end)
      pen = end
      handle = next
    }
    last = kind
  }
  finish()
  return lines
}

export { linesFromPath }
