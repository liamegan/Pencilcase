/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {Array<[number, number]>} Loop
 */

/** @type {(value: any) => value is [number, number]} */
const isPoint = (value) =>
  Array.isArray(value) && Number.isFinite(value[0]) && Number.isFinite(value[1])

/** @type {(name: string, value: any, need: string) => void} */
const checkList = (name, value, need) => {
  if (typeof value === "string" || typeof value?.[Symbol.iterator] !== "function")
    throw new TypeError(`${name} must be ${need}.`)
}

/**
 * Copies one line's points, so nothing that was passed in is ever changed.
 * @type {(name: string, line: unknown) => Loop}
 */
const readPoints = (name, line) => {
  if (typeof line === "string")
    throw new TypeError(
      `${name} is a string, but needs points. With SVGriddle, use strokeLines() for lines and polygons() for a cell's shape.`
    )
  const list = Array.isArray(line) ? line : /** @type {any} */ (line)?.points
  if (!Array.isArray(list))
    throw new TypeError(`${name} must be a list of points, or an object with points.`)
  const wrong = list.findIndex((point) => !isPoint(point))
  if (wrong >= 0)
    throw new TypeError(`${name} has a point that isn't [x, y] with finite numbers, at ${wrong}.`)
  return list.map(([x, y]) => [x, y])
}

/** Some libraries repeat the first point of a closed line. @type {(points: Loop) => void} */
const dropRepeat = (points) => {
  while (points.length > 1) {
    const [first, last] = [points[0], points[points.length - 1]]
    if (first[0] !== last[0] || first[1] !== last[1]) return
    points.pop()
  }
}

/**
 * Lines with fewer than two points draw nothing, and are dropped.
 * @param {Iterable<LineInput>} lines
 * @returns {Line[]}
 * @throws {TypeError}
 */
const readLines = (lines) => {
  checkList("lines", lines, "a list of lines")
  return [...lines].flatMap((line, i) => {
    const points = readPoints(`lines[${i}]`, line)
    const closed = !Array.isArray(line) && !!(/** @type {any} */ (line).closed)
    if (closed) dropRepeat(points)
    if (points.length < 2) return []
    return [{ points, closed: closed && points.length > 2 }]
  })
}

/**
 * A shape's loops. Those with fewer than three points enclose nothing, and are dropped.
 * @param {Shape} shape
 * @returns {Loop[]}
 * @throws {TypeError}
 */
const readShape = (shape) => {
  checkList("shape", shape, "a list of loops. Put a single one in a list: [loop]")
  const loops = [...shape]
  if (isPoint(loops[0]))
    throw new TypeError("shape must be a list of loops. Put a single one in a list: [points].")
  return loops
    .map((loop, i) => {
      const points = readPoints(`shape[${i}]`, loop)
      if (!Array.isArray(loop) && !(/** @type {any} */ (loop).closed))
        throw new TypeError(`shape[${i}] is an open line, so it has no inside.`)
      dropRepeat(points)
      return points
    })
    .filter((points) => points.length > 2)
}

/** @type {(points: Loop) => number} */
const lengthOf = (points) => {
  let total = 0
  for (let i = 1; i < points.length; i++)
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  return total
}

export { isPoint, lengthOf, readLines, readShape }
