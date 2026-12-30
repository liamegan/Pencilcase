/** @import { Line } from "./line.js" */

/**
 * @typedef {Object} Shape
 *   Something to draw lines from, or an obstacle for them. Make one with {@link fromPolygons}, {@link fromImageData} or {@link fromCoverage}.
 * @property {true} isShape Marks it as a shape. There's nothing else inside.
 */

/**
 * @typedef {Object} Placement
 *   Where a picture goes on the page.
 * @property {number} [x=0] Left edge.
 * @property {number} [y=0] Top edge.
 * @property {number} [width] The page's width by default.
 * @property {number} [height] The page's height by default.
 */

/**
 * @typedef {"rings" | "spiral" | "hatching" | "skeleton" | "outline"} LineKind
 *   A kind of line. `rings` are the steps themselves, `spiral` joins them into as few lines as possible, `hatching` is short strokes across them, `skeleton` is where they collapse or meet, and `outline` is the shape's edge.
 */

/**
 * @typedef {"inside" | "outside" | "both"} Side
 *   Which side of the outline a line is on. `both` is for lines that are free to cross it.
 */

/**
 * @typedef {Object} FromSides
 *   Steps lines from only some sides of the shape, like waves leaving a shore. They bend round corners and obstacles, and stop where they meet.
 * @property {number} [facing=0] Which way the sides face, in radians clockwise from up.
 * @property {number} [spread=Math.PI / 3] How far off that a side may face, in radians either way. At π every side counts.
 * @property {boolean} [obstacle=false] Whether lines step away from the obstacle too.
 * @property {boolean} [stopAtWalls=true] Whether lines stop at the shape's other sides. When false they carry on across the page, and only the chosen sides and the obstacle are in the way.
 */

/**
 * @typedef {Object} HatchOptions
 *   Short strokes across the rings.
 * @property {number} [spacing] Distance between strokes along a ring.
 * @property {number} [length=0.8] Length, as a multiple of the gap between rings.
 * @property {number} [angle=0] Radians to lean, between -π/2 and π/2.
 * @property {number} [jitter=0.3] Randomness in position, length and lean, from 0 to 1.
 */

/**
 * @typedef {Object} OutsideOptions
 *   Draws lines outside the shape differently from those inside. Anything left out is the same as inside, except `draw`.
 * @property {Array<"rings" | "hatching">} [draw] `["rings"]` by default.
 * @property {number} [spacing] As in {@link TraceOptions}.
 * @property {number} [growth] As in {@link TraceOptions}.
 * @property {number} [maxSteps] As in {@link TraceOptions}.
 * @property {HatchOptions} [hatch] As in {@link TraceOptions}.
 */

/**
 * @typedef {Object} NoiseOptions
 *   Warps the steps themselves, more the deeper they go. Lines never cross because of it.
 * @property {number} [strength=0.5] From 0 to 0.95.
 * @property {number} [size] Size of the noise's features. 18% of the page by default.
 */

/**
 * @typedef {Object} LengthOptions
 *   Draws only part of each line.
 * @property {number} [start=1] Share of each line to draw at the first step, from 0 to 1.
 * @property {number} [end=1] The same at the last step.
 * @property {number} [from=0.5] Where along the line that part sits: 0 is its start, 0.5 the middle and 1 its end. Closed lines start at their top.
 * @property {number} [vary=0] How far it may stray from there at random. At 1 it can be anywhere.
 */

/**
 * @typedef {Object} WobbleOptions
 *   Shakes the finished lines. They can touch or cross if it's strong.
 * @property {number} [start=0] Furthest a point may stray at the first step.
 * @property {number} [end] The same at the last step. Half the spacing by default.
 * @property {number} [size] Size of the wobbles. Twice the spacing by default.
 * @property {number} [vary=0.3] How differently neighbouring lines wobble, from 0 to 1.
 */

/**
 * @typedef {Object} PenPoint
 *   What a {@link PenRule} knows about each point along a line.
 * @property {number} gaps How much to leave out here, from 0 to 1.
 * @property {number} size Rough length of a gap.
 * @property {number} time From 0 where the lines set off to 1 at the last step.
 * @property {number} along Distance from the start of this line.
 * @property {number} length The whole line's length.
 * @property {number} x Distance from the page's left edge.
 * @property {number} y Distance from the page's top edge.
 * @property {number} step Which step the line is on, counting from 0.
 * @property {number} random From 0 to 1, fixed for each line.
 * @property {(v: number, channel?: number) => number} wander Smooth noise along the line, spread evenly from 0 to 1 and different for every line. It changes about once per 1 of `v`. Another whole-number channel gives unrelated noise.
 * @property {(x: number, y: number, channel?: number) => number} patch The same across the page, so neighbouring lines agree.
 */

/**
 * @callback PenRule
 *   Decides where the pen is down. It's asked at points all along every line.
 * @param {PenPoint} point
 * @returns {boolean} True to draw, false to leave a gap.
 */

/**
 * @typedef {Object} GapsOptions
 *   Lifts the pen along the finished lines, cutting them into parts.
 * @property {PenRule} [pen] Decides where. One of {@link pens}, or your own. `pens.drift` by default.
 * @property {number} [start=0] How much to leave out at the first step, from 0 to 1.
 * @property {number} [end=0.5] The same at the last step.
 * @property {number} [size] Rough length of a gap. Twice the spacing by default.
 * @property {number} [sample] Distance between the points where the pen is asked.
 * @property {number} [minStroke] Shortest part worth drawing.
 */

/**
 * @typedef {Object} TraceOptions
 *   The page, and what to draw on it. Lengths can be in any unit. Those left out are worked out from the page's size and the spacing.
 * @property {number} width Page width.
 * @property {number} height Page height.
 * @property {number} [spacing] Distance between lines. A fortieth of the page's shorter side by default.
 * @property {number} [growth=1] Multiplies the spacing after every step.
 * @property {number} [maxSteps=500] Most steps to take, counting the outline.
 * @property {LineKind | LineKind[]} [draw="rings"] The kinds of line to draw.
 * @property {"outline" | FromSides} [from="outline"] Where lines step from: the whole outline, inward, or only some sides.
 * @property {Shape} [obstacle] A second shape that lines can't cross.
 * @property {OutsideOptions} [outside] Rules of their own for lines outside the shape. Needs `from.stopAtWalls` to be false.
 * @property {number} [smooth=0] Rounds corners off more the deeper lines go, from 0 to 0.7. Only from the whole outline.
 * @property {NoiseOptions} [noise] Warps the steps.
 * @property {number} [twist=0] Radians each step turns past the last, about the middle of the page. Twisted lines can cross, and leave the page.
 * @property {HatchOptions} [hatch] Settings for hatching.
 * @property {number} [prune] Trims the skeleton's branches into minor corners. Higher trims more. 2% of the page by default.
 * @property {boolean} [splitSpiral=false] Cuts spirals into a line per lap, so that each has a depth of its own.
 * @property {LengthOptions} [length] Draws only part of each line.
 * @property {WobbleOptions} [wobble] Shakes the lines.
 * @property {GapsOptions} [gaps] Leaves gaps in the lines.
 * @property {number} [buildUp=1] How wobble and gaps grow from start to end. Above 1 holds off for longer.
 * @property {number} [seed=1] A whole number that picks the random arrangement.
 * @property {number} [resolution=512] Samples along the page's longer side. More is finer and slower.
 * @property {number} [tolerance] Furthest a line may stray when it's simplified. 0 keeps every point.
 */

/**
 * @typedef {Object} SVGOptions
 *   How to draw an SVG file.
 * @property {string | ((line: Line) => string)} [stroke="#000"] Colour, for all lines or each one.
 * @property {number | ((line: Line) => number)} [strokeWidth] For all lines or each one. A thousandth of the page by default.
 * @property {string} [unit] Unit for the file's size, such as `mm`. Left out, it fills the space it's given.
 * @property {number} [decimals=2] Decimal places to keep.
 * @property {(line: Line) => Record<string, string | number | null | undefined>} [attributes] More attributes for each line, such as `stroke-dasharray`.
 */

/**
 * @typedef {Object} Drawing
 *   Finished lines.
 * @property {Line[]} lines Every line, those underneath first.
 * @property {number} width Page width.
 * @property {number} height Page height.
 * @property {(options?: SVGOptions) => string} toSVG A whole SVG file, with a group for each kind of line.
 */

/**
 * @typedef {Object} Tracer
 *   Remembers the slow parts of a drawing between calls.
 * @property {(shape: Shape, options: TraceOptions) => Drawing} trace The same as the {@link trace} function.
 */

/**
 * @typedef {Object} LineInfo
 *   Optional details for a new {@link Line}, copied to the properties of the same names.
 * @property {boolean} [closed=false] Whether the last point joins back to the first.
 * @property {LineKind | null} [kind] What it was drawn as.
 * @property {Side | null} [side] Which side of the outline it's on.
 * @property {number | null} [step] Which step it belongs to.
 * @property {number | null} [distance] How far from the outline its step is.
 * @property {number | null} [depth] From 0 at the outline to 1 at the last step.
 * @property {number | null} [gap] Distance on to the next step.
 * @property {number | null} [source] A number shared by parts of the same line.
 */

/**
 * @typedef {Object} LinePoint
 *   A place on a line, and which way it's going there.
 * @property {number} x Distance from the page's left edge.
 * @property {number} y Distance from the page's top edge.
 * @property {number} along Distance from the line's start.
 * @property {[number, number]} tangent Direction of the line, with a length of 1.
 * @property {[number, number]} normal Direction across the line, to its left, with a length of 1.
 * @property {number} angle Direction of the line in radians, clockwise on screen from pointing right. SVG's `rotate()` needs degrees.
 * @property {number} curvature How tightly it bends: 1 divided by the radius. Positive when it curves towards the normal, and 0 when straight. A sharp corner only shows up with a `span`.
 */

/**
 * @typedef {Object} PlacedDetails
 *   What `place` adds to a position.
 * @property {number} index Which of the widths you gave this is for.
 * @property {number} width That width.
 * @property {string} transform Moves and turns it into place, ready for SVG.
 */

/**
 * @typedef {LinePoint & PlacedDetails} Placed
 *   Where one thing goes. The position is the middle of its base.
 */

/**
 * @typedef {Object} NearestPoint
 *   The closest place on a line to a point on the page.
 * @property {number} x Distance from the page's left edge.
 * @property {number} y Distance from the page's top edge.
 * @property {number} along Distance from the line's start.
 * @property {number} across Distance from the line to the point. Negative on the side away from the normal.
 */

/**
 * @typedef {Object} PlaceOptions
 *   How to space things along a line.
 * @property {number} [gap=0] Space between them. Negative to overlap.
 * @property {"start" | "center" | "end" | "justify"} [align="start"] Where they go. `justify` spreads them over the whole line, ignoring `gap`.
 * @property {number} [from=0] Distance along the line to begin at.
 * @property {number} [across=0] Lifts them off the line, along its normal.
 * @property {number} [maxTurn=2 * Math.PI] Most radians the line may bend under one of them. They move along to skip anything tighter.
 * @property {boolean} [repeat=false] Goes back to the first when it runs out, until the line is full.
 */

/**
 * @typedef {Object} WarpOptions
 *   Where to put artwork on a line, and how closely to bend it.
 * @property {number} [along=0] Where the artwork's x = 0 goes.
 * @property {number} [across=0] Where the artwork's y = 0 goes.
 * @property {number} [scale=1] Makes it larger or smaller first.
 * @property {boolean} [closed=false] Whether each list of points is a closed outline, so its closing edge bends too.
 * @property {number} [tolerance=0.05] Furthest a bent edge may stray from its true curve.
 */

export { trace, createTracer } from "./trace.js"
export { fromPolygons, fromImageData, fromCoverage } from "./shapes.js"
export { Line } from "./line.js"
export { pens } from "./pens.js"
