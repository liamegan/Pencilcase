import { checkNotNegative, readLines, simplifyLine, simplifyLoop } from "@liamegan1/shared"
import { DEFAULTS } from "./options.js"

/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineInput} LineInput
 */

/** @type {(lines: Line[], tolerance: number) => Line[]} */
const simplifyLines = (lines, tolerance) =>
  lines.map(({ points, closed }) => ({
    points: (closed ? simplifyLoop : simplifyLine)(points, tolerance),
    closed,
  }))

/**
 * Drops points that make no visible difference. Every point you gave stays within
 * `tolerance` of the new line, and the ends don't move.
 * @param {Iterable<LineInput>} lines
 * @param {number} [tolerance] How far off a point can be. 0.02 by default, well under a pen's width in millimetres.
 * @returns {Line[]}
 * @throws {RangeError} A `RangeError` when `tolerance` is negative.
 * @throws {TypeError} A `TypeError` when something isn't a line.
 */
const simplify = (lines, tolerance = DEFAULTS.simplify) =>
  simplifyLines(readLines("lines", lines), checkNotNegative("tolerance", tolerance))

export { simplify, simplifyLines }
