/**
 * @typedef {Object} Line
 *   One pen stroke.
 * @property {Array<[number, number]>} points The points in drawing order. A closed line doesn't repeat its first point at the end.
 * @property {boolean} closed Whether the line returns to its first point.
 */

/**
 * @typedef {Object} Glyph
 *   How a font draws one character.
 * @property {number} width How far it moves along, in the font's units.
 * @property {string} path SVG path data, in the font's units with y pointing up.
 */

/**
 * @typedef {Object} Font
 *   A font to write with, from {@link readFont}.
 * @property {string} name The font's name.
 * @property {number} unitsPerEm How many of the font's units make up its size.
 * @property {number} missingWidth The gap to leave for a character it doesn't have, in its units.
 * @property {Record<string, Glyph>} glyphs What it draws for each character.
 * @property {ReadonlyArray<readonly [string, string, number]>} kerning Pairs to move closer together: any character in the first string followed by any in the second, and by how much.
 */

/**
 * @typedef {Object} Spot
 *   Somewhere to draw a letter. What Contourist's `place()` gives you fits as it is.
 * @property {number} x The middle of the letter's base.
 * @property {number} y The middle of the letter's base.
 * @property {number} [angle=0] Which way the text runs, in radians, clockwise on screen from pointing right.
 */

/**
 * @typedef {Object} Letter
 *   One character of the text, spaces included.
 * @property {string} char The character.
 * @property {number} width How far it moves the text along, with the space before the next letter.
 * @property {Line[]} lines Its strokes, where the text puts them.
 * @property {(spot: Spot) => Line[]} at Draws it somewhere else.
 */

/**
 * @typedef {Object} Writing
 *   Text, ready to draw.
 * @property {Line[]} lines Every stroke, in reading order.
 * @property {number} width The width of the widest line of text.
 * @property {Letter[]} letters Every character but the line breaks, in reading order.
 */

/**
 * @typedef {Object} WriteOptions
 *   How to set the text.
 * @property {number} size The font size. Capitals are about two thirds of it in the built-in font.
 * @property {number} [x=0] Where the text starts, or its middle or end if you set `align`.
 * @property {number} [y=0] The baseline of the first line of text, which letters sit on.
 * @property {"start" | "center" | "end"} [align="start"] Which part of each line of text goes at `x`.
 * @property {number} [lineHeight=1.4] The distance between lines of text, as a multiple of the size.
 * @property {number} [letterSpacing=0] Extra space between letters. It can be negative.
 * @property {number} [maxWidth] Wraps the text between words to keep within this width. A single word that's wider stays whole.
 * @property {number} [flatness=0.05] How far the short straight lines that make up a curve may stray from it.
 * @property {Font} [font] A font from {@link readFont}. Relief SingleLine by default.
 * @property {"throw" | "skip"} [missing="throw"] What to do about characters the font doesn't have. `"skip"` leaves a gap.
 */

export { write } from "./write.js"
export { readFont } from "./font.js"
