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
 *   A line to draw: a list of points, or any object with `points` and maybe `closed`. Contourist's lines and SVGriddle's `strokeLines()` fit as they are.
 */

/**
 * @typedef {Object} Line
 *   One pen stroke.
 * @property {Array<[number, number]>} points The points in drawing order. A closed line doesn't repeat its first point at the end.
 * @property {boolean} closed Whether the line returns to its first point.
 */

/**
 * @typedef {Object} LayerInput
 *   Everything one pen draws.
 * @property {Iterable<LineInput>} lines What to draw.
 * @property {string} [name="pen"] Shown in plotting software, after the layer's number.
 * @property {string} [stroke="#000"] The pen's colour.
 * @property {number} [strokeWidth=0.3] The pen's width.
 */

/**
 * @typedef {Object} Layer
 *   One pen's lines, ready to plot.
 * @property {string} name As you gave it.
 * @property {string} stroke The pen's colour.
 * @property {number} strokeWidth The pen's width.
 * @property {Line[]} lines The tidied lines, in drawing order.
 */

/**
 * @typedef {Object} DedupeOptions
 *   What counts as ink drawn twice.
 * @property {number} [tolerance=0.05] How close two lines have to be.
 * @property {number} [minOverlap=1] The shortest stretch to remove. Shorter ones stay, as removing them would cost a pen lift.
 */

/**
 * @typedef {Object} OrderOptions
 *   How lines are put in order.
 * @property {boolean} [rotateClosed=true] Whether a closed line can start at its point nearest the pen, rather than where it was drawn from.
 */

/**
 * @typedef {Object} OrderLinesOptions
 *   Options for {@link order} on its own.
 * @property {boolean} [rotateClosed=true] Whether a closed line can start at its point nearest the pen, rather than where it was drawn from.
 * @property {Point} [home=[0, 0]] Where the pen starts.
 */

/**
 * @typedef {"mm" | "cm" | "in" | "pt" | "pc" | "px" | ""} Unit
 *   A unit SVG knows. Leave it empty for a file with no size of its own.
 */

/**
 * @typedef {Object} PlanOptions
 *   The page, and how to tidy lines. The default distances suit millimetres.
 * @property {number} width The page's width.
 * @property {number} height The page's height.
 * @property {Unit} [unit="mm"] The unit for the SVG's size.
 * @property {number | false} [margin=0] Cuts off anything outside the page, less this margin. `false` leaves lines as long as they are.
 * @property {number | false} [simplify=0.02] Drops points this close to the line without them. `false` keeps every point.
 * @property {DedupeOptions | false} [dedupe] Removes ink drawn twice, including lines you doubled on purpose. `false` keeps it.
 * @property {number | false} [join=0.05] Joins lines whose ends are this close. `false` leaves them apart.
 * @property {OrderOptions | false} [order] Orders lines to shorten the travel between them. `false` keeps your order.
 * @property {Point} [home=[0, 0]] Where the pen starts and finishes each layer.
 */

/**
 * @typedef {Object} SVGOptions
 *   Options for a plot's `toSVG()`.
 * @property {number} [decimals=3] Decimal places to keep.
 * @property {string} [title] The file's title.
 * @property {string} [description] Notes to keep in the file, such as a seed. Plotting software ignores them.
 * @property {string} [background] A colour for the page, to look at on screen. Leave it out for plotting, as some software would draw its outline.
 */

/**
 * @typedef {Object} StatsOptions
 *   How fast the plotter is. Time one real plot to get these right for yours.
 * @property {number} [drawSpeed=50] Units a second with the pen down.
 * @property {number} [travelSpeed=150] Units a second with the pen up.
 * @property {number} [liftTime=0.3] Seconds to lift the pen and lower it again.
 */

/**
 * @typedef {Object} LayerStats
 *   What it takes to draw one layer.
 * @property {string} name The layer's name.
 * @property {number} lines How many lines, with a pen lift for each.
 * @property {number} points How many points they have.
 * @property {number} penDown Distance drawn.
 * @property {number} penUp Distance travelled between lines, from home and back.
 * @property {number} seconds A rough time. It ignores speeding up and slowing down, so many short lines take longer than it says.
 */

/**
 * @typedef {Object} Stats
 *   Totals for a plot, and the same for each layer.
 * @property {number} lines How many lines, with a pen lift for each.
 * @property {number} points How many points they have.
 * @property {number} penDown Distance drawn.
 * @property {number} penUp Distance travelled between lines, from home and back.
 * @property {number} seconds A rough time. It ignores speeding up and slowing down, so many short lines take longer than it says.
 * @property {LayerStats[]} layers One for each layer, in the same order.
 */

/**
 * @typedef {Object} Plot
 *   Tidied layers, ready to save.
 * @property {number} width The page's width.
 * @property {number} height The page's height.
 * @property {Layer[]} layers One for each you gave, in the same order.
 * @property {(options?: SVGOptions) => string} toSVG A whole SVG file. Inkscape, AxiDraw and vpype read each group as a layer.
 * @property {(options?: StatsOptions) => Stats} stats Distances, and a rough time.
 */

export { plan } from "./plan.js"
export { simplify } from "./simplify.js"
export { dedupe } from "./dedupe.js"
export { join } from "./join.js"
export { order } from "./order.js"
