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
 * @typedef {readonly Point[] | Readonly<LineLike>} LineInput
 *   A line: a list of points, or any object with `points` and maybe `closed`. Contourist's lines and SVGriddle's `strokeLines()` fit as they are.
 */

/**
 * @typedef {Object} Line
 *   One line.
 * @property {Array<[number, number]>} points The points in drawing order. A closed line doesn't repeat its first point at the end.
 * @property {boolean} closed Whether the line returns to its first point.
 */

/**
 * @typedef {Iterable<LineInput>} Shape
 *   A list of loops: lists of points, or closed lines. Where loops overlap they cut holes in each other, as with SVG's `fill-rule="evenodd"`, so an outline followed by its holes works as is.
 */

/**
 * @typedef {Object} ClipOptions
 *   What to keep of the lines.
 * @property {"inside" | "outside"} [keep="inside"] Which side of the shape's edge to keep. Anything that runs along the edge counts as inside.
 * @property {number} [minLength=0.2] Drops cut pieces shorter than this. Lines that weren't cut always stay.
 */

/**
 * @typedef {Object} HatchOptions
 *   How to fill the shape.
 * @property {number} spacing The distance between lines.
 * @property {number} [angle=0] The lines' direction, in radians. 0 is level, and larger angles turn clockwise on screen.
 * @property {"page" | "shape" | Point} [anchor="page"] What the lines are measured from. `"page"` is the page's corner, so separate shapes with the same spacing and angle line up. `"shape"` is the middle of the shape.
 * @property {number} [offset=0.5] How far the lines sit from the anchor, as a share of the spacing.
 * @property {boolean} [connect=false] Joins the end of each line to the start of the next, where there's room inside the shape, for fewer pen lifts.
 * @property {number} [minLength=0.2] Drops lines shorter than this.
 */

export { clip } from "./clip.js"
export { hatch } from "./hatch.js"
export { inset } from "./inset.js"
export { merge } from "./merge.js"
