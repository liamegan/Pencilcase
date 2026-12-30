import { Edges, checkNotNegative, fill, readLines, readShape } from "@liamegan1/shared"
import { cutLine } from "./cut-line.js"

/**
 * @typedef {import("./index.js").ClipOptions} ClipOptions
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 * @typedef {import("./index.js").Shape} Shape
 */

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
  const given = readLines("lines", lines)
  const edges = new Edges(readShape(shape))
  return given.flatMap((line) => cutLine(line, edges, keep === "inside", minLength))
}

export { clip }
