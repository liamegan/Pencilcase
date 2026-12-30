import { checkFlag, checkPoint, distance, fill, readLines } from "@liamegan1/shared"
import { endOf, startOf } from "./lines.js"
import { DEFAULTS } from "./options.js"
import { PointGrid } from "./point-grid.js"

/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 * @typedef {import("./index.js").OrderLinesOptions} OrderLinesOptions
 */

/** @type {(lines: Line[], home: readonly [number, number], rotateClosed: boolean) => Line[]} */
const orderLines = (lines, home, rotateClosed) => {
  // Everywhere the pen could start each line.
  /** @type {Array<{line: number, at: number}>} */
  const entries = []
  /** @type {number[]} The first entry of each line, and one past the last. */
  const first = []
  lines.forEach(({ points, closed }, line) => {
    first.push(entries.length)
    if (closed && rotateClosed) points.forEach((_, at) => entries.push({ line, at }))
    else if (closed) entries.push({ line, at: 0 })
    else entries.push({ line, at: 0 }, { line, at: points.length - 1 })
  })
  first.push(entries.length)
  const starts = new PointGrid(entries.map(({ line, at }) => lines[line].points[at]))

  /** @type {Line[]} */
  const out = []
  let pen = home
  while (starts.size) {
    const { line, at } = entries[starts.nearest(pen)]
    for (let i = first[line]; i < first[line + 1]; i++) starts.remove(i)
    const { points, closed } = lines[line]
    let turned = points
    if (closed) turned = [...points.slice(at), ...points.slice(0, at)]
    else if (at) turned = [...points].reverse()
    const next = { points: turned, closed }
    out.push(next)
    pen = endOf(next)
  }
  return out
}

/**
 * How far the pen travels between lines, from home and back.
 * @type {(lines: Line[], home: readonly [number, number]) => number}
 */
const travelOf = (lines, home) => {
  let pen = home
  let total = 0
  for (const line of lines) {
    total += distance(pen, startOf(line))
    pen = endOf(line)
  }
  return total + distance(pen, home)
}

/**
 * Orders lines so the pen travels less between them. It always draws the nearest line
 * next, from whichever end is closer. That isn't the shortest route there is, but it's
 * quick and usually removes most of the travel.
 * @param {Iterable<LineInput>} lines
 * @param {OrderLinesOptions} [options]
 * @returns {Line[]}
 * @throws {TypeError} A `TypeError` when something isn't a line, or an option isn't known.
 */
const order = (lines, options) => {
  const { home, rotateClosed } = fill("options", options, {
    ...DEFAULTS.order,
    home: /** @type {import("./index.js").Point} */ ([0, 0]),
  })
  return orderLines(
    readLines("lines", lines),
    checkPoint("home", home),
    checkFlag("rotateClosed", rotateClosed)
  )
}

export { order, orderLines, travelOf }
