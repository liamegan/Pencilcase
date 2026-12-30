/**
 * @typedef {readonly [number, number]} Point
 *   A position on the page, as `[x, y]`.
 */

/**
 * @typedef {"radians" | "degrees"} AngleType
 *   The unit for angles.
 */

/**
 * @typedef {Object} TurtlemanOptions
 *   The page, the turtle and its pen.
 * @property {number} [width=500] The page's width.
 * @property {number} [height=500] The page's height.
 * @property {Point} [startPosition] Where the turtle starts. By default it's the middle of the page.
 * @property {number} [heading=0] Which way it faces to start with. 0 is right, and larger angles turn clockwise.
 * @property {boolean} [penDown=true] Whether it draws as it moves.
 * @property {string} [strokeColour="black"] The pen's colour.
 * @property {number} [strokeWidth=2] The pen's width.
 * @property {AngleType} [angleType="radians"] The unit for every angle, including those in command strings.
 * @property {string} [filename="turtleman_drawing"] The name for downloads, without `.svg`.
 * @property {number} [precision=2] Decimal places to keep in the SVG. Points always keep them all.
 * @property {"contiguous" | "discrete"} [mode="contiguous"] Whether the SVG has a path for each line, or a separate element for each of its segments.
 * @property {boolean} [crop=true] Whether to cut lines off at the edge of the page.
 * @property {Point} [offset=[0, 0]] Moves everything that's drawn from here on, without moving the turtle.
 * @property {"round" | "butt" | "square"} [lineCap="round"] How lines end in the SVG.
 */

/**
 * @typedef {Object} Line
 *   One line the turtle drew.
 * @property {Array<[number, number]>} points The points in drawing order. A closed line doesn't repeat its first point at the end.
 * @property {boolean} closed Whether the line returns to its first point.
 * @property {string} strokeColour The pen's colour.
 * @property {number} strokeWidth The pen's width.
 */

/**
 * @typedef {Object} Layer
 *   Everything drawn with one pen, ready for Easel or Penup.
 * @property {string} name The pen's colour, and its width if several pens share that colour.
 * @property {string} stroke The pen's colour.
 * @property {number} strokeWidth The pen's width.
 * @property {Line[]} lines In drawing order.
 */

/**
 * @typedef {Object} LineGroup
 *   A line to add. Lines from other packages fit as they are.
 * @property {readonly Point[]} points The points in drawing order.
 * @property {boolean} [closed=false] Whether the line returns to its first point.
 * @property {string} [strokeColour] The pen's colour. By default it's the turtle's.
 * @property {number} [strokeWidth] The pen's width. By default it's the turtle's.
 */

export { Turtleman } from "./turtleman.js"
