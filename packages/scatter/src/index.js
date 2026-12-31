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

/**
 * @typedef {Object} DetailedMotif
 *   A motif with more to draw than its outline.
 * @property {Shape} shape Its shape, which is what's used to fit it.
 * @property {Iterable<readonly Point[] | Readonly<LineLike>>} [lines] More lines to draw along with it, such as a leaf's veins.
 */

/**
 * @typedef {Shape | DetailedMotif} Motif
 *   Something to pack. It can be any size, and anywhere, as `scale` and `rotation` work from its own `[0, 0]`.
 */

/**
 * @typedef {Object} PackMotifsOptions
 *   What size to draw motifs, and how closely to pack them.
 * @property {number} min The smallest scale. 1 is the size you drew it.
 * @property {number} max The largest scale.
 * @property {number} [gap=0] The least space between motifs, and between a motif and the shape's edge.
 * @property {boolean} [rotate=true] Turns motifs to fit. Without it, they all stay the way up you drew them.
 * @property {number} [seed=1] A whole number. Each one gives a different result, and the same one always gives the same result.
 */

/**
 * @typedef {Object} Line
 *   One line of a motif, where it's been placed.
 * @property {Array<[number, number]>} points The points in drawing order.
 * @property {boolean} closed Whether the line returns to its first point.
 */

/**
 * @typedef {Object} Placement
 *   One motif, where it's been placed.
 * @property {number} motif Which one it is, by its place in your list.
 * @property {[number, number]} position Where the motif's own `[0, 0]` is on the page.
 * @property {number} scale Its size, as a multiple of what you drew.
 * @property {number} rotation How far it's turned about `position`, in radians, clockwise on screen.
 * @property {Line[]} lines The finished lines, ready to draw: its shape's loops, then any other lines it has.
 */

export { packMotifs } from "./pack-motifs.js"
export { pack } from "./pack.js"
export { scatter } from "./scatter.js"
