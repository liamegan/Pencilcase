import { describe, expect, test, vi } from "vitest"
import { write } from "@liamegan1/lettering"
import { plan } from "@liamegan1/penup"
import { fromPolygons, trace } from "contourist"
import { combine, square } from "svgriddle"
import { draw, pathOf, toSVG } from "../src/index.js"

const page = { width: 100, height: 50 }
const square10 = [[0, 0], [10, 0], [10, 10], [0, 10]]
const target = (localName = "svg") => ({ localName, innerHTML: "<old/>", setAttribute: vi.fn() })
const count = (text, part) => text.split(part).length - 1

describe("pathOf", () => {
  test("takes lines in every form", () => {
    expect(pathOf(square10)).toBe("M0 0L10 0L10 10L0 10")
    expect(pathOf({ points: square10, closed: true })).toBe("M0 0L10 0L10 10L0 10Z")
    expect(pathOf({ points: [...square10, [0, 0]], closed: true })).toBe("M0 0L10 0L10 10L0 10Z")
    expect(pathOf("M0 0A5 5 0 0 1 9 9")).toBe("M0 0A5 5 0 0 1 9 9")
    expect(pathOf([[1, 1]])).toBe("")
  })

  test("rounds", () => {
    const line = [[1 / 3, -0.00001], [2, 3]]
    expect(pathOf(line)).toBe("M0.333 0L2 3")
    expect(pathOf(line, 0)).toBe("M0 0L2 3")
    expect(() => pathOf(line, -1)).toThrow("decimals")
  })
})

describe("toSVG", () => {
  test("makes a whole file", () => {
    const layers = [{ name: "box", lines: [{ points: square10, closed: true }], stroke: "red", strokeWidth: 0.5 }]
    expect(toSVG(layers, { ...page, unit: "mm", title: "A & B", description: "seed <7>", background: "#fff" })).toBe(
      `<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="50mm" viewBox="0 0 100 50">
<title>A &amp; B</title>
<desc>seed &lt;7&gt;</desc>
<rect width="100" height="50" fill="#fff"/>
<g id="box" fill="none" stroke="red" stroke-width="0.5" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0L10 0L10 10L0 10Z"/></g>
</svg>
`
    )
  })

  test("has sensible defaults", () => {
    const svg = toSVG([{ lines: [square10] }], page)
    expect(svg).toContain('stroke="#000" stroke-width="0.1"')
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50">')
    expect(svg).not.toMatch(/ id=|<rect|<title/)
  })

  test("fills holes as holes", () => {
    expect(toSVG([{ lines: [square10], fill: "gold", stroke: "none", strokeWidth: 0 }], page)).toContain(
      'fill="gold" fill-rule="evenodd" stroke="none" stroke-width="0"'
    )
  })
})

describe("draw", () => {
  test("replaces what's there and sets the page", () => {
    const svg = target()
    draw(svg, [{ name: "a", lines: [square10] }, { lines: "M0 0L5 5" }], page)
    expect(svg.setAttribute.mock.calls).toEqual([["viewBox", "0 0 100 50"]])
    expect(svg.innerHTML).not.toContain("<old/>")
    // Several drawings can share a page, so names aren't ids.
    expect(svg.innerHTML).toContain('<g data-name="a"')
    expect(svg.innerHTML.indexOf("M0 0L10")).toBeLessThan(svg.innerHTML.indexOf("M0 0L5 5"))
  })

  test("leaves a group on the page it's in", () => {
    const group = target("g")
    draw(group, [{ lines: [square10] }], page)
    expect(group.setAttribute).not.toHaveBeenCalled()
    expect(group.innerHTML).toContain("<path")
  })

  test("takes the page you use for the other packages", () => {
    const [plain, shared] = [target(), target()]
    draw(plain, [{ lines: [square10] }], page)
    draw(shared, [{ lines: [square10] }], { ...page, margin: 5, unit: "mm" })
    expect(shared.innerHTML).toBe(plain.innerHTML)
  })

  test("explains a selector that found nothing", () => {
    expect(() => draw(null, [], page)).toThrow("Did your selector find one?")
  })
})

describe("attributes", () => {
  test("go on the layer, and can replace its own", () => {
    const svg = toSVG([{ lines: [square10], attributes: { class: "x", "stroke-linecap": "butt", opacity: null } }], page)
    expect(svg).toMatch(/<g [^>]*class="x"/)
    expect(count(svg, "stroke-linecap")).toBe(1)
    expect(svg).toContain('stroke-linecap="butt"')
    expect(svg).not.toContain("opacity")
  })

  test("can differ for each line, from the line you gave", () => {
    const lines = [{ points: square10, depth: 0.2 }, { points: [], depth: 0.5 }, { points: square10, depth: 0.8 }]
    const attributes = vi.fn(({ depth }, i) => ({ opacity: depth, "data-i": i }))
    const svg = toSVG([{ lines, attributes }], page)
    expect(attributes.mock.calls[0][0]).toBe(lines[0])
    expect(svg).toContain('<path d="M0 0L10 0L10 10L0 10" opacity="0.8" data-i="2"/>')
    expect(count(svg, "<path")).toBe(2)
  })

  test("can't break out of the markup", () => {
    const nasty = '"/><script>alert(1)</script>'
    const svg = toSVG(
      [{ name: nasty, stroke: nasty, fill: nasty, lines: [nasty], attributes: { class: nasty } }],
      { ...page, title: nasty, description: nasty, background: nasty }
    )
    expect(svg).not.toContain("<script")
    expect(count(svg, "<path")).toBe(1)
    expect(() => toSVG([{ lines: [], attributes: { "a><script": 1 } }], page)).toThrow("can't be an attribute's name")
  })
})

describe("with the other packages", () => {
  const grid = combine([square()], page)

  test("draws a grid's arcs, strokes and cells", () => {
    expect(count(toSVG([{ lines: grid.path() }], page), "<path")).toBe(1)
    expect(count(toSVG([{ lines: grid.strokes() }], page), "<path")).toBe(grid.strokes().length)
    expect(count(toSVG([{ lines: grid.cells.map((c) => c.path()), fill: "red" }], page), "<path")).toBe(grid.cells.length)
  })

  test("draws Contourist's lines and Lettering's", () => {
    const { lines } = trace(fromPolygons([square10.map(([x, y]) => [x * 3 + 10, y * 3 + 10])]), { ...page, spacing: 3 })
    const words = write("Hi", { size: 10 }).lines
    const svg = toSVG([{ lines, attributes: ({ step }) => ({ "data-step": step }) }, { lines: words }], page)
    expect(count(svg, "<path")).toBe(lines.length + words.length)
    expect(svg).toContain('data-step="1"')
  })

  test("previews Penup's layers as they are", () => {
    const { layers } = plan([{ name: "grid", stroke: "teal", lines: grid.strokeLines() }], page)
    expect(toSVG(layers, page)).toContain('<g id="grid" fill="none" stroke="teal" stroke-width="0.3"')
  })
})

test("mistakes are explained", () => {
  expect(() => toSVG({ lines: [] }, page)).toThrow("Put a single one in a list")
  expect(() => toSVG([{ lines: [] }], { width: 5 })).toThrow("height must be a number above 0")
  expect(() => toSVG([{ lines: [] }])).toThrow("width must be a number above 0")
  expect(() => toSVG([{ lines: [] }], { ...page, unit: "metres" })).toThrow('unit can\'t be "metres"')
  expect(() => toSVG([null], page)).toThrow("layers[0] must be an object")
  expect(() => toSVG([{}], page)).toThrow("layers[0].lines must be a list of lines")
  expect(() => toSVG([{ lines: [], color: "red" }], page)).toThrow('layers[0] has no "color"')
  expect(() => toSVG([{ lines: [], strokeWidth: -1 }], page)).toThrow("layers[0].strokeWidth")
  expect(() => toSVG([{ lines: [], stroke: 5 }], page)).toThrow("layers[0].stroke must be a string")
  expect(() => toSVG([{ lines: [[[0, 0], [1, "a"]]] }], page)).toThrow("layers[0].lines[0] has a point")
})
