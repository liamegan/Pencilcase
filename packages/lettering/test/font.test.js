import { expect, test } from "vitest"
import { readFont, write } from "../src/index.js"

const svg = `<?xml version="1.0"?>
<!-- <font id="Not this one"> -->
<svg xmlns="http://www.w3.org/2000/svg"><defs>
<font id="Tiny" horiz-adv-x="400"><font-face font-family='Tiny &amp; Co' units-per-em="500"
  ascent="400" />
<missing-glyph horiz-adv-x="300" />
<glyph unicode=" " horiz-adv-x="200" />
<glyph unicode="&#x41;" glyph-name="A" d="M 0 0 L 100 400
  L 200 0" />
<glyph unicode="&gt;" glyph-name="greater" horiz-adv-x="250" d="M0 0L100 50L0 100" />
<glyph unicode="V" glyph-name="V" d="M0 400L100 0L200 400" />
<glyph unicode="V" glyph-name="V.alt" d="M9 9L8 8" />
<glyph unicode="fi" glyph-name="f_i" d="M9 9L8 8" />
<glyph glyph-name="unused" d="M9 9L8 8" />
<hkern g1="A,unused" g2="V" k="50" />
<hkern u1="V" u2="A,&gt;" k="25" />
<hkern g1="unused" g2="V" k="99" />
</font></defs></svg>`

test("reads an SVG font", () => {
  const font = readFont(svg)
  expect(font).toMatchObject({ name: "Tiny & Co", unitsPerEm: 500, missingWidth: 300 })
  expect(Object.keys(font.glyphs)).toEqual([" ", "A", ">", "V"])
  expect(font.glyphs.V).toEqual({ width: 400, path: "M0 400L100 0L200 400" })
  expect(font.kerning).toEqual([["A", "V", 50], ["V", "A>", 25]])
})

test("writes with it", () => {
  const { lines, width } = write("AV", { size: 50, font: readFont(svg) })
  expect(width).toBeCloseTo(75)
  expect(lines.map(({ points }) => points.map((p) => p.map((v) => v + 0)))).toEqual([
    [[0, 0], [10, -40], [20, 0]], [[35, -40], [45, 0], [55, -40]],
  ])
  expect(() => write("B", { size: 50, font: readFont(svg) })).toThrow('Tiny & Co has no "B"')
})

test("says when it isn't one", () => {
  expect(() => readFont("<svg></svg>")).toThrow("no <font>")
  expect(() => readFont(new Uint8Array(4))).toThrow("svg must be the text")
  expect(() => readFont('<font id="a"></font>')).toThrow("no characters")
  expect(() => readFont('<font id="a"><glyph unicode="a" d="M0 0A1 1 0 0 0 5 5"/></font>')).toThrow("Can't read the path")
})
