import { distance, lengthOf as lengthOfPoints } from "@liamegan1/shared"

/** @typedef {import("./index.js").Line} Line */

/** @type {(line: Line) => number} */
const lengthOf = ({ points, closed }) =>
  lengthOfPoints(points) + (closed ? distance(points[points.length - 1], points[0]) : 0)

/** @type {(line: Line) => [number, number]} */
const startOf = ({ points }) => points[0]

/**
 * Where the pen is after drawing a line.
 * @type {(line: Line) => [number, number]}
 */
const endOf = ({ points, closed }) => points[closed ? 0 : points.length - 1]

export { endOf, lengthOf, startOf }
