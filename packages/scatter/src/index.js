/**
 * @typedef {readonly [number, number]} Point
 *   A position on the page, as `[x, y]`.
 */

/**
 * @typedef {Object} LineLike
 *   Any object with points. Anything else on it is ignored.
 * @property {readonly Point[]} points The points in drawing order.
 * @property {boolean} [closed=false] Whether the line returns to its first point.
 */

/**
 * @typedef {readonly Point[] | Readonly<LineLike>} Loop
 *   A closed line: a list of points, or an object with `points` whose `closed` is true.
 */

/**
 * @typedef {Iterable<Loop>} Shape
 *   A list of loops. Where loops overlap they cut holes in each other, as with SVG's `fill-rule="evenodd"`, so an outline followed by its holes works as is.
 */

/**
 * @typedef {Object} ScatterOptions
 *   How to spread points.
 * @property {number | ((x: number, y: number) => number)} spacing The least distance between points, or a function that gives it for each place. Two points are kept apart by the average of theirs. Where it isn't a number above 0, or is infinite, the shape is left empty.
 * @property {number} [seed=1] A whole number. Each one gives a different result, and the same one always gives the same result.
 */

/**
 * @typedef {Object} PackOptions
 *   What size circles to pack, and how closely.
 * @property {number} min The smallest radius.
 * @property {number} max The largest radius.
 * @property {number} [gap=0] The least space between circles, and between a circle and the shape's edge.
 * @property {number} [seed=1] A whole number. Each one gives a different result, and the same one always gives the same result.
 */

/**
 * @typedef {Object} Circle
 *   One circle, which is also a closed line that other packages can draw.
 * @property {[number, number]} centre Its middle, as `[x, y]`.
 * @property {number} radius How far its edge is from its middle.
 * @property {Array<[number, number]>} points Points round its edge, close enough together to look smooth.
 * @property {boolean} closed Always true.
 */

export { pack } from "./pack.js"
export { scatter } from "./scatter.js"
