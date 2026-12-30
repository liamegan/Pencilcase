/**
 * @typedef {readonly [number, number]} Point
 *   A position on the page, as `[x, y]`.
 */

/**
 * @typedef {(x: number, y: number) => number} Surface
 *   A number for each point of the page, like the height of a landscape. {@link noise} and {@link distance} make one.
 */

/**
 * @typedef {(x: number, y: number) => readonly [number, number]} Field
 *   A direction for each point of the page, as `[dx, dy]`. Its length doesn't matter, except that lines stop where it's zero. {@link angles}, {@link curl} and {@link slope} make one.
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
 * @typedef {Object} Line
 *   One line.
 * @property {Array<[number, number]>} points The points in drawing order. A closed line doesn't repeat its first point at the end.
 * @property {boolean} closed Whether the line returns to its first point.
 */

/**
 * @typedef {Object} NoiseOptions
 *   What the noise is like.
 * @property {number} scale Roughly how far apart its hills are, in the page's units.
 * @property {number} [seed=1] A whole number. Each one gives different noise, and the same one always gives the same noise.
 * @property {number} [octaves=2] How many layers of detail to add up. Each is half the size of the one before, and half as strong.
 */

/**
 * @typedef {Object} SurfaceOptions
 *   How the surface is measured.
 * @property {number} [step=0.01] How far either side of a point to look. Use a smaller step if your whole page is only a few units across.
 */

/**
 * @typedef {Object} AroundOptions
 *   How the flow meets the obstacles.
 * @property {number} reach How far from an obstacle the flow starts to bend. Beyond this it's unchanged.
 */

/**
 * @typedef {Object} FlowOptions
 *   What to fill, and how closely.
 * @property {Shape} shape The area to fill. Leave out obstacles by adding their loops, as holes.
 * @property {number | Surface} spacing The distance between lines, or a function that gives it for each point. Where that isn't a number above 0, or is infinite, the shape is left empty.
 * @property {number} [closest=0.5] How near a line may get to another before it stops, as a share of the spacing. Closer to 1 is more even, with more and shorter lines.
 * @property {number} [minLength] Drops lines shorter than this. By default it's the spacing.
 * @property {number} [maxLength=Infinity] The longest a line may be. The flow carries on after a gap, as dashes.
 * @property {Iterable<Point>} [seeds] Where to start the first lines. By default it's the middle of the shape's bounds.
 * @property {(x: number, y: number) => boolean} [stopAt] Ends lines wherever it returns true.
 */

export { around } from "./around.js"
export { distance } from "./distance.js"
export { angles, curl, noise, slope } from "./fields.js"
export { flow } from "./flow.js"
