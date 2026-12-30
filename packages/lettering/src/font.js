import { linesFromPath } from "./path.js"

/**
 * @typedef {import("./index.js").Font} Font
 * @typedef {import("./index.js").Glyph} Glyph
 */

/** @type {Record<string, string>} */
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }

/** @type {(text: string) => string} */
const decode = (text) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex, decimal, name) => {
    if (name) return ENTITIES[name] ?? whole
    const code = hex ? parseInt(hex, 16) : Number(decimal)
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole
  })

/** Every tag with this name, as its attributes. @type {(svg: string, name: string) => Array<Map<string, string>>} */
const tagsOf = (svg, name) =>
  [...svg.matchAll(new RegExp(`<${name}\\s((?:[^>"']|"[^"]*"|'[^']*')*)>`, "g"))].map(
    ([, attributes]) =>
      new Map(
        [...attributes.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(
          ([, key, double, single]) => [key, decode(double ?? single)]
        )
      )
  )

/** @type {(value: string | undefined, otherwise: number) => number} */
const numberOr = (value, otherwise) => {
  const number = value === undefined || value === "" ? NaN : Number(value)
  return Number.isFinite(number) ? number : otherwise
}

/**
 * Reads an SVG font, such as those that come with Inkscape's Hershey Text. An SVG font
 * holds letters as strokes, unlike a TTF or OTF, which holds their outlines.
 * @param {string} svg The file's contents.
 * @returns {Font}
 * @throws {TypeError} A `TypeError` when it isn't an SVG font.
 */
const readFont = (svg) => {
  if (typeof svg !== "string") throw new TypeError("svg must be the text of an SVG font.")
  const text = svg.replace(/<!--[^]*?-->/g, "")
  const [font] = tagsOf(text, "font")
  if (!font) throw new TypeError("There's no <font> in that SVG. TTF and OTF files won't work.")
  const [face = new Map()] = tagsOf(text, "font-face")
  const [missing = new Map()] = tagsOf(text, "missing-glyph")
  const unitsPerEm = numberOr(face.get("units-per-em"), 1000)
  const width = numberOr(font.get("horiz-adv-x"), unitsPerEm / 2)

  /** @type {Record<string, Glyph>} */
  const glyphs = Object.create(null)
  /** @type {Map<string, string>} */
  const named = new Map()
  for (const glyph of tagsOf(text, "glyph")) {
    const char = glyph.get("unicode")
    // Some glyphs stand for several characters, or for none. The first for each one wins.
    if (!char || [...char].length !== 1 || glyphs[char]) continue
    const path = (glyph.get("d") ?? "").replace(/\s+/g, " ").trim()
    // Fail now rather than when it's first written.
    linesFromPath(path, unitsPerEm)
    glyphs[char] = { width: numberOr(glyph.get("horiz-adv-x"), width), path }
    const name = glyph.get("glyph-name")
    if (name) named.set(name, char)
  }
  if (!Object.keys(glyphs).length) throw new TypeError("That SVG font has no characters in it.")

  /** @type {(pair: Map<string, string>, side: 1 | 2) => string} */
  const charsOf = (pair, side) => {
    const names = (pair.get(`g${side}`) ?? "").split(",").map((name) => named.get(name.trim()) ?? "")
    const chars = (pair.get(`u${side}`) ?? "").split(",").filter((char) => [...char].length === 1)
    return [...names, ...chars].join("")
  }
  /** @type {Array<[string, string, number]>} */
  const kerning = tagsOf(text, "hkern")
    .map((pair) => /** @type {[string, string, number]} */ ([charsOf(pair, 1), charsOf(pair, 2), numberOr(pair.get("k"), 0)]))
    .filter(([first, second, by]) => first && second && by)

  return {
    name: face.get("font-family") ?? font.get("id") ?? "SVG font",
    unitsPerEm,
    missingWidth: numberOr(missing.get("horiz-adv-x"), width),
    glyphs,
    kerning,
  }
}

/** @type {WeakMap<Font, Map<string, Array<[Set<string>, number]>>>} */
const kernings = new WeakMap()

/**
 * How much closer the second character should sit to the first, in the font's units.
 * @type {(font: Font, first: string, second: string) => number}
 */
const kern = (font, first, second) => {
  let rules = kernings.get(font)
  if (!rules) {
    rules = new Map()
    for (const [firsts, seconds, by] of font.kerning) {
      const after = new Set(seconds)
      for (const char of firsts) {
        const list = rules.get(char)
        if (list) list.push([after, by])
        else rules.set(char, [[after, by]])
      }
    }
    kernings.set(font, rules)
  }
  return rules.get(first)?.find(([after]) => after.has(second))?.[1] ?? 0
}

export { kern, readFont }
