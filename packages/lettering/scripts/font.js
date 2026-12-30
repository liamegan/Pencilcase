// Writes src/relief.js from the SVG font in font/. Only needed if the font changes.
import { readFileSync, writeFileSync } from "node:fs"
import { readFont } from "../src/font.js"

const svg = readFileSync(new URL("../font/ReliefSingleLineSVG-Regular.svg", import.meta.url), "utf8")
const { glyphs, kerning, ...font } = readFont(svg)

/** @type {(value: unknown) => string} */
const text = (value) => JSON.stringify(value).replace(/[\u007f-\u009f\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`)

const lines = Object.entries(glyphs)
  // Line breaks never reach the font.
  .filter(([char]) => char >= " ")
  .map(([char, { width, path }]) => `    ${text(char)}: { width: ${width}, path: ${text(path)} },`)

writeFileSync(
  new URL("../src/relief.js", import.meta.url),
  // The licence has to stay with the font, and builds keep comments that start with a !.
  `/*!
 * Relief SingleLine, converted from its SVG font.
 * Copyright 2022 The Relief SingleLine Project Authors (https://github.com/isdat-type/Relief-SingleLine)
 * Licensed under the SIL Open Font License, Version 1.1. See OFL.txt.
 */

// Made by scripts/font.js, so change that instead.

/** @type {import("./index.js").Font} */
const relief = {
  name: "Relief SingleLine",
  unitsPerEm: ${font.unitsPerEm},
  missingWidth: ${font.missingWidth},
  glyphs: {
${lines.join("\n")}
  },
  kerning: [
${kerning.map((rule) => `    ${text(rule)},`).join("\n")}
  ],
}

export { relief }
`
)
console.log(`${lines.length} characters, ${kerning.length} kerning rules`)
