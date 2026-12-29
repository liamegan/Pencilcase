import { describe, expect, test } from "vitest"
import { fromPolygons, trace } from "contourist"
import { combine, polar, square } from "svgriddle"
import { plan } from "../src/index.js"
import { circle, hatch, inkDistance, inkLength, makeRandom, open, rect, ring, segmentSet } from "./helpers.js"

const page = { width: 100, height: 100 }
const untouched = { simplify: false, dedupe: false, join: false, order: false }

/** Only the cut, so its pieces can be checked. */
const cut = (lines, margin = 0) =>
  plan([{ lines }], { ...page, ...untouched, margin }).layers[0].lines

describe("cutting to the page", () => {
  test("splits lines that leave and come back", () => {
    const [a, b, ...rest] = cut([open([-10, 50], [50, 50], [50, 150], [80, 150], [80, 90])])
    expect(rest).toEqual([])
    const near = (points) => points.map((p) => p.map((v) => expect.closeTo(v, 3)))
    expect(a).toEqual({ points: near([[0, 50], [50, 50], [50, 100]]), closed: false })
    expect(b).toEqual({ points: near([[80, 100], [80, 90]]), closed: false })
  })

  test("cuts a segment that crosses the whole page", () => {
    const [line] = cut([open([-100, -100], [200, 200])], 10)
    expect(inkLength([line])).toBeCloseTo(Math.hypot(80, 80), 2)
  })

  test("keeps the first point of a closed line inside a piece", () => {
    const out = cut([ring([50, 50], [90, 50], [120, 60], [90, 70], [50, 70])])
    expect(out).toHaveLength(1)
    expect(out[0].closed).toBe(false)
    expect(out[0].points).toContainEqual([50, 50])
    expect(out[0].points).toHaveLength(6)
  })

  test("leaves lines alone when they stay on, even along the edge", () => {
    const lines = [rect(10, 10, 80, 80), circle(50, 50, 20), open([10 - 1e-9, 20], [10 - 1e-9, 80])]
    expect(cut(lines, 10)).toEqual(lines)
  })

  test("drops lines that are off the page or only touch it", () => {
    expect(cut([open([-5, 0], [-5, 50]), open([-10, 10], [10, -10.1])])).toEqual([])
    expect(cut([rect(-50, -50, 200, 200)])).toEqual([])
  })

  test("can be turned off", () => {
    const lines = [open([-10, 50], [150, 50])]
    expect(cut(lines, false)).toEqual(lines)
  })
})

describe("plan", () => {
  const random = makeRandom(7)
  const outlines = []
  const shading = []
  for (let i = 0; i < 12; i++) {
    const [x, y] = [random.range(0, 70), random.range(0, 70)]
    outlines.push(rect(x, y, 20, 20))
    shading.push(...hatch(x, y, 20, 0.9, i))
  }
  // Touching squares share edges.
  for (let i = 0; i < 4; i++) outlines.push(rect(20 + i * 10, 92, 10, 6))
  const layers = [
    { name: "ink", stroke: "#111", strokeWidth: 0.5, lines: random.shuffle(outlines) },
    { name: "shade", stroke: "#555", lines: random.shuffle(shading) },
  ]

  test("draws the same ink with less travel, and changes nothing you gave it", () => {
    const before = structuredClone(layers)
    const plot = plan(layers, page)
    const raw = plan(layers, { ...page, ...untouched })
    expect(layers).toEqual(before)
    expect(plot.layers.map(({ name, stroke, strokeWidth }) => [name, stroke, strokeWidth])).toEqual([
      ["ink", "#111", 0.5],
      ["shade", "#555", 0.3],
    ])
    plot.layers.forEach(({ lines }, i) => {
      expect(inkDistance(layers[i].lines, lines)).toBeLessThan(0.1)
      expect(inkDistance(lines, layers[i].lines)).toBeLessThan(0.1)
    })
    const [a, b] = [raw.stats(), plot.stats()]
    expect(b.penUp).toBeLessThan(a.penUp * 0.4)
    expect(b.seconds).toBeLessThan(a.seconds)
    // Three shared edges of 6 mm each are drawn once.
    expect(a.layers[0].penDown - b.layers[0].penDown).toBeGreaterThan(17)
  })

  test("can leave every step out", () => {
    const { lines } = plan(layers, { ...page, ...untouched, margin: false }).layers[1]
    expect(lines).toEqual(layers[1].lines)
  })

  test("takes SVGriddle's strokes and Contourist's lines as they are", () => {
    const grid = combine([square(), polar()], page)
    const drawing = trace(fromPolygons([circle(50, 50, 40).points]), { ...page, twist: 4, spacing: 3 })
    const plot = plan([{ lines: grid.strokeLines() }, { lines: drawing.lines }], { ...page, margin: 5 })
    for (const { lines } of plot.layers) {
      expect(lines.length).toBeGreaterThan(0)
      for (const { points } of lines)
        for (const v of points.flat()) {
          expect(v).toBeGreaterThan(4.99)
          expect(v).toBeLessThan(95.01)
        }
    }
  })

  test("copes with no layers and empty ones", () => {
    expect(plan([], page).stats()).toMatchObject({ lines: 0, seconds: 0, layers: [] })
    const plot = plan([{ lines: [] }], page)
    expect(plot.stats()).toMatchObject({ lines: 0, penUp: 0, seconds: 0 })
    expect(plot.toSVG()).toContain('inkscape:label="1-pen"')
  })

  test("says what's wrong with its options", () => {
    const using = (options) => () => plan([], { ...page, ...options })
    expect(() => plan([])).toThrow(/width/)
    expect(() => plan(undefined, page)).toThrow(TypeError)
    expect(() => plan([{}], page)).toThrow(/layers\[0\]\.lines/)
    expect(() => plan([{ lines: [], color: "red" }], page)).toThrow(/stroke/)
    expect(() => plan([{ lines: [], strokeWidth: 0 }], page)).toThrow(RangeError)
    expect(using({ height: -1 })).toThrow(RangeError)
    expect(using({ margin: 50 })).toThrow(RangeError)
    expect(using({ unit: "miles" })).toThrow(RangeError)
    expect(using({ simplify: true })).toThrow(RangeError)
    expect(using({ dedupe: { tolerance: 0 } })).toThrow(RangeError)
    expect(using({ order: true })).toThrow(TypeError)
    expect(using({ home: [0] })).toThrow(TypeError)
    expect(using({ sort: false })).toThrow(/order/)
  })
})

describe("stats", () => {
  const plot = plan(
    [
      { name: "a", lines: [open([10, 0], [20, 0]), open([20, 10], [20, 30])] },
      { name: "b", lines: [rect(0, 0, 10, 10)] },
    ],
    { ...page, ...untouched }
  )

  test("times each layer from home and back", () => {
    const stats = plot.stats({ drawSpeed: 10, travelSpeed: 20, liftTime: 1 })
    const [a, b] = stats.layers
    expect(a).toMatchObject({ name: "a", lines: 2, points: 4, penDown: 30 })
    expect(a.penUp).toBeCloseTo(20 + Math.hypot(20, 30))
    expect(a.seconds).toBeCloseTo(3 + a.penUp / 20 + 2)
    expect(b).toMatchObject({ name: "b", lines: 1, points: 4, penDown: 40, penUp: 0 })
    expect(stats).toMatchObject({ lines: 3, points: 8, penDown: 70 })
    expect(stats.seconds).toBeCloseTo(a.seconds + b.seconds)
  })

  test("needs sensible speeds", () => {
    expect(() => plot.stats({ drawSpeed: 0 })).toThrow(RangeError)
    expect(() => plot.stats({ speed: 1 })).toThrow(TypeError)
  })
})

describe("toSVG", () => {
  const plot = plan(
    [
      { name: "outline", stroke: "#112233", strokeWidth: 0.5, lines: [rect(10, 10, 20, 20)] },
      { name: 'a <&> "b"', lines: [open([0, 0], [1.23456, 2])] },
    ],
    { width: 148, height: 210, ...untouched }
  )

  test("writes a layer for each pen, in millimetres", () => {
    expect(plot.toSVG()).toBe(
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="148mm" height="210mm" viewBox="0 0 148 210">
<g id="layer1" inkscape:groupmode="layer" inkscape:label="1-outline" fill="none" stroke="#112233" stroke-width="0.5" stroke-linecap="round" stroke-linejoin="round">
<path d="M10 10L30 10L30 30L10 30Z"/>
</g>
<g id="layer2" inkscape:groupmode="layer" inkscape:label="2-a &lt;&amp;&gt; &quot;b&quot;" fill="none" stroke="#000" stroke-width="0.3" stroke-linecap="round" stroke-linejoin="round">
<path d="M0 0L1.235 2"/>
</g>
</svg>
`
    )
  })

  test("adds only what you ask for", () => {
    const svg = plot.toSVG({ decimals: 1, title: "Seed 4", description: "a & b", background: "#eee" })
    expect(svg).toContain("<title>Seed 4</title>\n<desc>a &amp; b</desc>")
    expect(svg).toContain('<rect width="148" height="210" fill="#eee"/>')
    expect(svg).toContain('d="M0 0L1.2 2"')
    expect(() => plot.toSVG({ decimals: -1 })).toThrow(RangeError)
    expect(() => plot.toSVG({ background: true })).toThrow(TypeError)
    expect(() => plot.toSVG({ precision: 1 })).toThrow(/decimals/)
  })

  test("has no size without a unit, and never writes -0", () => {
    const svg = plan([{ lines: [open([-0.0001, 0], [5, 5])] }], { ...page, margin: false, unit: "" }).toSVG()
    expect(svg).toContain('inkscape" viewBox="0 0 100 100">')
    expect(svg).toContain('d="M0 0L5 5"')
  })
})

test("handles a big drawing in good time", () => {
  const random = makeRandom(8)
  const lines = Array.from({ length: 20000 }, () => {
    const [x, y] = [random.range(0, 98), random.range(0, 98)]
    return open([x, y], [x + random.range(0, 2), y + random.range(0, 2)])
  })
  const started = performance.now()
  const plot = plan([{ lines }], { ...page, dedupe: { tolerance: 0.001 }, join: false })
  expect(performance.now() - started).toBeLessThan(10000)
  expect(segmentSet(plot.layers[0].lines)).toHaveLength(20000)
})
