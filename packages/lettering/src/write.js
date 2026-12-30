import { checkChoice, checkNumber, checkPositive, fill } from "@liamegan1/shared"
import { kern } from "./font.js"
import { linesFromPath } from "./path.js"
import { relief } from "./relief.js"

/**
 * @typedef {import("./index.js").Font} Font
 * @typedef {import("./index.js").Letter} Letter
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").WriteOptions} WriteOptions
 * @typedef {import("./index.js").Writing} Writing
 */

/** How far along each line of text its anchor is. @type {Record<string, number>} */
const ALIGN = { start: 0, center: 0.5, end: 1 }

/**
 * One character's strokes, placed by the middle of its base.
 * @type {(lines: Line[], x: number, y: number, angle: number) => Line[]}
 */
const moveLines = (lines, x, y, angle) => {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return lines.map(({ points, closed }) => ({
    points: points.map(([px, py]) => [x + px * cos - py * sin, y + px * sin + py * cos]),
    closed,
  }))
}

/**
 * Splits characters into lines of text, as [start, end] pairs. Spaces where a line wraps
 * belong to neither side.
 * @type {(chars: string[], widths: number[], maxWidth: number) => Array<[number, number]>}
 */
const wrap = (chars, widths, maxWidth) => {
  /** @type {Array<[number, number]>} */
  const rows = []
  let start = 0
  /** Where the last word that fits ends, and the next one starts. @type {[number, number] | null} */
  let gap = null
  let used = 0
  for (let i = 0; i < chars.length; i++) {
    used += widths[i]
    if (chars[i] === " ") {
      // Leading spaces are an indent rather than somewhere to wrap.
      if (gap && gap[1] === i) gap = [gap[0], i + 1]
      else if (chars.slice(start, i).some((char) => char !== " ")) gap = [i, i + 1]
    } else if (gap && used > maxWidth * (1 + 1e-9)) {
      rows.push([start, gap[0]])
      start = gap[1]
      gap = null
      used = widths.slice(start, i + 1).reduce((sum, width) => sum + width, 0)
    }
  }
  rows.push([start, chars.length])
  return rows
}

/**
 * Writes text as single strokes. Letters sit on `y`, and y points down the page as it does
 * in SVG. A line break starts a new line of text.
 * @param {string} text
 * @param {WriteOptions} options
 * @returns {Writing}
 * @throws {RangeError} A `RangeError` when an option is out of range, or the font doesn't have a character.
 * @throws {TypeError} A `TypeError` when the text isn't a string, or an option isn't known.
 */
const write = (text, options) => {
  if (typeof text !== "string") throw new TypeError("text must be a string.")
  const settings = fill(
    "options",
    options,
    {
      x: 0,
      y: 0,
      align: "start",
      lineHeight: 1.4,
      letterSpacing: 0,
      flatness: 0.05,
      font: relief,
      missing: "throw",
    },
    ["size", "maxWidth"]
  )
  const { x, y, align, lineHeight, letterSpacing, flatness, font, missing } = settings
  const size = checkPositive("size", options?.size)
  const maxWidth = options.maxWidth === undefined ? Infinity : checkPositive("maxWidth", options.maxWidth)
  checkNumber("x", x)
  checkNumber("y", y)
  checkPositive("lineHeight", lineHeight)
  checkNumber("letterSpacing", letterSpacing)
  checkPositive("flatness", flatness)
  checkChoice("align", align, Object.keys(ALIGN))
  checkChoice("missing", missing, ["throw", "skip"])
  if (!font?.glyphs || !font.kerning) throw new TypeError("font must come from readFont.")

  const scale = size / font.unitsPerEm
  // One code point for an accented letter, as fonts have them, however it was typed.
  const rows = text.normalize("NFC").replace(/\t|\u00a0/g, " ").split(/\r\n?|\n/).map((row) => [...row])
  const unknown = new Set(rows.flat().filter((char) => char !== " " && !Object.hasOwn(font.glyphs, char)))
  if (unknown.size && missing === "throw")
    throw new RangeError(
      `${font.name} has no ${[...unknown].map((char) => `"${char}"`).join(", ")}. Set missing to "skip" to leave a gap.`
    )

  /** Each character's strokes, about the start of its base. @type {Map<string, Line[]>} */
  const drawn = new Map()
  /** @type {(char: string) => Line[]} */
  const strokesOf = (char) => {
    let lines = drawn.get(char)
    if (!lines) {
      lines = linesFromPath(font.glyphs[char]?.path ?? "", flatness / scale).map(({ points, closed }) => ({
        points: points.map(([px, py]) => [px * scale, -py * scale]),
        closed,
      }))
      drawn.set(char, lines)
    }
    return lines
  }

  /** @type {Letter[]} */
  const letters = []
  let widest = 0
  let baseline = y
  for (const chars of rows) {
    const widths = chars.map((char, i) => {
      const width = font.glyphs[char]?.width ?? font.missingWidth
      const closer = i + 1 < chars.length ? kern(font, char, chars[i + 1]) : 0
      return (width - closer) * scale + letterSpacing
    })
    const wrapped = wrap(chars, widths, maxWidth + letterSpacing)
    wrapped.forEach(([start, end], r) => {
      const total = widths.slice(start, end).reduce((sum, width) => sum + width, 0)
      // There's no letter after the last one to space it from.
      const width = end > start ? total - letterSpacing : 0
      widest = Math.max(widest, width)
      let along = x - width * ALIGN[align]
      // Spaces where the text wraps are still letters, so that none go missing.
      const next = wrapped[r + 1]?.[0] ?? end
      for (let i = start; i < next; i++) {
        const [char, room] = [chars[i], widths[i]]
        /** @type {Letter["at"]} */
        const at = (spot) => {
          const { x: atX, y: atY, angle = 0 } = spot ?? {}
          checkNumber("x", atX)
          checkNumber("y", atY)
          checkNumber("angle", angle)
          const half = room / 2
          return moveLines(strokesOf(char), atX - half * Math.cos(angle), atY - half * Math.sin(angle), angle)
        }
        letters.push({ char, width: room, lines: moveLines(strokesOf(char), along, baseline, 0), at })
        along += room
      }
      baseline += size * lineHeight
    })
  }
  return { lines: letters.flatMap(({ lines }) => lines), width: widest, letters }
}

export { write }
