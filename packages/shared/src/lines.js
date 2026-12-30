/**
 * @typedef {[number, number]} Point
 * @typedef {{points: Point[], closed: boolean}} Line A closed line doesn't repeat its first point.
 */

/** @type {(value: any) => value is Point} */
const isPoint = (value) =>
  Array.isArray(value) && Number.isFinite(value[0]) && Number.isFinite(value[1])

/** @type {(a: readonly number[], b: readonly number[]) => boolean} */
const same = (a, b) => a[0] === b[0] && a[1] === b[1]

/** @type {(a: readonly number[], b: readonly number[]) => number} */
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])

/**
 * A point part of the way from one to another. The ends come back exactly.
 * @type {(a: readonly number[], b: readonly number[], t: number) => Point}
 */
const between = ([ax, ay], [bx, by], t) => {
  if (t === 0) return [ax, ay]
  if (t === 1) return [bx, by]
  return [ax + (bx - ax) * t, ay + (by - ay) * t]
}

/** @type {(points: ReadonlyArray<readonly number[]>) => number} */
const lengthOf = (points) => {
  let total = 0
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1], points[i])
  return total
}

/** Some libraries repeat the first point of a closed line. @type {(points: Point[]) => void} */
const dropRepeat = (points) => {
  while (points.length > 1 && same(points[0], points[points.length - 1])) points.pop()
}

/**
 * Copies one line's points, so nothing that was passed in is ever changed.
 * @type {(name: string, line: unknown) => Point[]}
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

/**
 * Copies a line into a plain one, or gives null if it has fewer than two points, as that
 * draws nothing.
 * @type {(name: string, line: any) => Line | null}
 */
const readLine = (name, line) => {
  const points = readPoints(name, line)
  const closed = !Array.isArray(line) && !!line.closed
  if (closed) dropRepeat(points)
  // A closed line all in one place is a dot, which a pen can still draw.
  if (closed && points.length === 1) points.push([...points[0]])
  return points.length > 1 ? { points, closed: closed && points.length > 2 } : null
}

/**
 * Copies lines into plain ones, and drops those that draw nothing.
 * @type {(name: string, lines: unknown) => Line[]}
 */
const readLines = (name, lines) => {
  if (typeof lines === "string" || typeof (/** @type {any} */ (lines)?.[Symbol.iterator]) !== "function")
    throw new TypeError(`${name} must be a list of lines.`)
  return [.../** @type {Iterable<any>} */ (lines)].flatMap((line, i) => readLine(`${name}[${i}]`, line) ?? [])
}

export { between, distance, dropRepeat, isPoint, lengthOf, readLine, readLines, readPoints, same }
