/**
 * @typedef {readonly [number, number]} Point
 *   A position on the page, as `[x, y]`.
 */

/**
 * @typedef {Object} LineLike
 *   Any object with points. Anything else on it is ignored, but still there for your own functions to use.
 * @property {readonly Point[]} points The points in drawing order.
 * @property {boolean} [closed=false] Whether the line returns to its first point.
 */

/**
 * @typedef {string | readonly Point[] | Readonly<LineLike>} LineInput
 *   A line: SVG path data, a list of points, or any object with `points` and maybe `closed`. Lines from every Pencilcase package fit as they are.
 */

/**
 * @typedef {Record<string, string | number | null | undefined>} Attributes
 *   SVG attributes by name, such as `{ class: "grid", "stroke-dasharray": "2 1" }`. Those that are null or undefined are left out.
 */

/**
 * @typedef {Object} Layer
 *   Lines that are drawn the same way. Penup's layers fit as they are.
 * @property {string | Iterable<LineInput>} lines What to draw. A single string of path data works too.
 * @property {string} [name] What the layer is, to find it by later.
 * @property {string} [stroke="#000"] The lines' colour, or `"none"`.
 * @property {number} [strokeWidth] The lines' width. By default it's a thousandth of the page's longer side.
 * @property {string} [fill="none"] A colour to fill lines with. Where parts of one line overlap they cut holes in each other.
 * @property {Attributes | ((line: any, index: number) => Attributes)} [attributes] More attributes for the whole layer, or a function that gives each line its own. It's called with the line as you gave it.
 */

/**
 * @typedef {"mm" | "cm" | "in" | "pt" | "pc" | "px" | ""} Unit
 *   A unit SVG knows. Leave it empty for a file with no size of its own.
 */

/**
 * @typedef {Object} PageOptions
 *   The page, and what else to put on it.
 * @property {number} width The page's width.
 * @property {number} height The page's height.
 * @property {Unit} [unit=""] The unit for a file's size. Only `toSVG` uses it.
 * @property {number | false} [margin] Ignored. It's here so that you can use the same page as for SVGriddle or Penup.
 * @property {string} [background] A colour for the page. There's none by default.
 * @property {number} [decimals=3] Decimal places to keep.
 * @property {string} [title] What the drawing is. Screen readers read it out, and browsers show it as a tooltip.
 * @property {string} [description] More about it, or notes to keep with the drawing, such as a seed.
 */

/**
 * @typedef {Object} Target
 *   Something to draw into. Every element in a page fits.
 * @property {string} innerHTML What's in it, which is replaced.
 * @property {string} localName Its tag's name.
 * @property {(name: string, value: string) => void} setAttribute Sets one of its attributes.
 */

export { draw, pathOf, toSVG } from "./svg.js"
