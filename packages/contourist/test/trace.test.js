import { describe, expect, test, vi } from "vitest"
import { combine, hexagonal } from "svgriddle"
import { createTracer, fromCoverage, fromImageData, fromPolygons, pens, trace } from "../src/index.js"
import { box, circle, crossings, distance } from "./helpers.js"

const A4 = { width: 210, height: 297 }

describe("rings on a page of any size", () => {
  test.each([
    ["portrait, in mm", 210, 297, 1],
    ["landscape", 297, 210, 1],
    ["a long strip", 600, 90, 0.4],
    ["inches", 8.5, 11, 0.04],
    ["pixels", 1920, 1080, 6],
  ])("%s", (_, width, height, scale) => {
    const [x, y, r] = [width / 2, height / 2, 80 * scale]
    const { lines } = trace(fromPolygons([circle(x, y, r)]), { width, height, spacing: r / 4 })
    expect(lines.map((l) => l.step)).toEqual([0, 1, 2, 3])
    const cell = Math.max(width, height) / 512
    lines.forEach((line, i) => {
      expect(line.closed).toBe(true)
      expect(line.distance).toBeCloseTo((r / 4) * i)
      for (const p of line.points) {
        expect(Math.abs(distance(p, [x, y]) - (r - line.distance))).toBeLessThan(cell * 0.25)
      }
    })
  })

  test("a shape that runs off the page is cut at its edge", () => {
    const { lines } = trace(fromPolygons([box(-50, 100, 400, 200)]), { ...A4, spacing: 20 })
    const [outline] = lines
    const xs = outline.points.map(([x]) => x)
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0)
    expect(Math.min(...xs)).toBeLessThan(2)
    expect(Math.max(...xs)).toBeGreaterThan(208)
    expect(Math.max(...xs)).toBeLessThanOrEqual(210)
  })

  test("waves cross a page that isn't square", () => {
    const { lines } = trace(fromPolygons([box(60, 60, 150, 120)]), {
      ...A4,
      spacing: 10,
      from: { facing: 0, spread: Math.PI / 9, stopAtWalls: false },
    })
    const ys = lines.flatMap((l) => l.points.map(([, y]) => y))
    const xs = lines.flatMap((l) => l.points.map(([x]) => x))
    expect(Math.max(...ys)).toBeGreaterThan(293)
    expect(Math.max(...ys)).toBeLessThan(297)
    expect(Math.max(...xs)).toBeGreaterThan(206)
    expect(Math.max(...xs)).toBeLessThan(210)
    // Straight below the side, lines are level with it.
    for (const x of [70, 105, 140]) {
      const gaps = lines.filter((l) => l.step === 5).map((l) => Math.abs(l.nearest(x, 110).across))
      expect(Math.min(...gaps)).toBeLessThan(0.2)
    }
  })

  test("smooth, noise and skeleton work on a page that isn't square", () => {
    const shape = fromPolygons([box(30, 30, 180, 260)])
    const { lines } = trace(shape, {
      ...A4, spacing: 10, smooth: 0.5, noise: { strength: 0.6 }, draw: ["rings", "skeleton"],
    })
    const rings = lines.filter((l) => l.kind === "rings")
    expect(rings.length).toBeGreaterThan(5)
    expect(crossings(rings)).toBe(0)
    const xs = lines.filter((l) => l.kind === "skeleton").flatMap((l) => l.points.map(([x]) => x))
    expect(Math.min(...xs)).toBeGreaterThan(30)
    expect(Math.max(...xs)).toBeLessThan(180)
  })
})

describe("line kinds and sides", () => {
  const shape = fromPolygons([circle(100, 100, 60)])
  const page = { width: 200, height: 200, spacing: 10 }

  test("every kind can be drawn at once", () => {
    const { lines } = trace(shape, {
      ...page, draw: ["outline", "rings", "spiral", "hatching", "skeleton"], prune: 0,
    })
    const kinds = new Set(lines.map((l) => l.kind))
    expect(kinds).toContain("rings")
    expect(kinds).toContain("spiral")
    expect(kinds).toContain("hatching")
    expect(kinds).toContain("outline")
    expect(lines.filter((l) => l.kind === "spiral")).toHaveLength(1)
  })

  // More strokes than a function can take as arguments. Slow on a busy machine, so allow longer.
  describe("hatching can be very dense", () => {
    const square = fromPolygons([box(50, 50, 150, 150)])
    const terms = { ...page, spacing: 20, resolution: 60, draw: ["hatching"] }

    test("inside", () => {
      const { lines } = trace(square, { ...terms, hatch: { spacing: 0.004 } })
      expect(lines.length).toBeGreaterThan(170_000)
    }, 30_000)

    test("outside", () => {
      const { lines } = trace(square, {
        ...terms,
        from: { stopAtWalls: false },
        outside: { draw: ["hatching"], hatch: { spacing: 0.005 } },
      })
      expect(lines.filter((l) => l.side === "outside").length).toBeGreaterThan(170_000)
    }, 30_000)
  })

  test("a spiral never crosses itself", () => {
    // Simplifying can nudge a lap over the next one by a hair, just where they part.
    for (const s of [shape, fromPolygons([box(30, 40, 170, 150)])]) {
      for (const spacing of [5, 10, 14]) {
        const { lines } = trace(s, { ...page, spacing, draw: "spiral", tolerance: 0, resolution: 200 })
        expect(crossings(lines)).toBe(0)
      }
    }
  })

  test("sides are labelled", () => {
    const from = { spread: Math.PI / 3, stopAtWalls: false }
    const sidesOf = (options) => [...new Set(trace(shape, { ...page, ...options }).lines.map((l) => l.side))]
    expect(sidesOf({})).toEqual(["inside"])
    expect(sidesOf({ from: { spread: Math.PI / 3 } })).toEqual(["inside"])
    expect(sidesOf({ from })).toEqual(["both"])
    expect(sidesOf({ from, outside: { spacing: 20 } }).sort()).toEqual(["inside", "outside"])
  })

  test("outside takes anything left out from inside", () => {
    const { lines } = trace(shape, {
      ...page, from: { stopAtWalls: false }, outside: {}, spacing: 15,
    })
    for (const line of lines) expect(line.gap).toBe(15)
  })

  test("an empty shape draws nothing", () => {
    expect(trace(fromPolygons([]), page).lines).toEqual([])
    expect(trace(fromPolygons([]), { ...page, from: {}, draw: ["rings", "skeleton", "outline"] }).lines).toEqual([])
    expect(trace(shape, { ...page, from: { facing: 0, spread: 0 } }).lines.length).toBeLessThan(20)
  })

  test("a spacing that shrinks to nothing still finishes", () => {
    const { lines } = trace(shape, { ...page, growth: 0.5 })
    expect(lines).toHaveLength(500)
  })

  test("a pen rule gets everything it's promised", () => {
    const pen = vi.fn(() => true)
    trace(shape, { ...page, gaps: { pen, end: 0.8 } })
    const [point] = pen.mock.calls[0]
    expect(Object.keys(point).sort()).toEqual(
      ["along", "gaps", "length", "patch", "random", "size", "step", "time", "wander", "x", "y"]
    )
    expect(Math.max(...pen.mock.calls.map(([p]) => p.gaps))).toBeCloseTo(0.8)
    expect(point.wander(0.3)).toBe(point.wander(0.3))
  })

  test.each(Object.keys(pens))("%s leaves out more when asked to", (name) => {
    const drawn = (amount) =>
      trace(shape, { ...page, gaps: { pen: pens[name], start: amount, end: amount } })
        .lines.reduce((sum, l) => sum + l.length, 0)
    expect(drawn(0.7)).toBeLessThan(drawn(0.3))
    expect(drawn(0.3)).toBeLessThan(drawn(0))
  })
})

describe("shapes", () => {
  const page = { width: 200, height: 100, spacing: 10 }
  const pixels = (width, height, inside) => {
    const data = new Uint8ClampedArray(width * height * 4)
    for (let i = 0; i < width * height; i++) data[i * 4 + 3] = inside(i % width, Math.floor(i / width)) ? 255 : 0
    return { data, width, height }
  }
  const boundsOf = ({ lines }) => {
    const xs = lines[0].points.map(([x]) => x)
    const ys = lines[0].points.map(([, y]) => y)
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  }
  const near = (actual, expected, within) =>
    actual.forEach((v, i) => expect(Math.abs(v - expected[i])).toBeLessThan(within))

  test("polygons land exactly where they're put", () => {
    near(boundsOf(trace(fromPolygons([box(20.3, 10.7, 90.1, 80.2)]), page)), [20.3, 10.7, 90.1, 80.2], 0.05)
  })

  test("polygons inside others are holes", () => {
    const { lines } = trace(fromPolygons([box(20, 10, 100, 90), box(40, 30, 80, 70)]), page)
    expect(lines.filter((l) => l.step === 0)).toHaveLength(2)
  })

  test("a cell from svgriddle", () => {
    const grid = combine([hexagonal({ side: 40, rotation: 0 })], { width: 200, height: 200 })
    const cell = grid.cellAt(100, 100)
    const { lines } = trace(fromPolygons(cell.polygons()), { width: 200, height: 200, spacing: 8 })
    expect(lines.length).toBeGreaterThan(3)
    for (const [x, y] of lines[1].points) expect(cell.contains(x, y)).toBe(true)
  })

  test.each([["finer than the grid", 1600], ["the same as it", 512], ["coarser than it", 100]])(
    "a picture %s",
    (_, width) => {
      const image = pixels(width, width / 2, (x, y) => x >= width / 4 && x < width / 2 && y >= width / 8 && y < width / 4)
      near(boundsOf(trace(fromImageData(image), page)), [50, 25, 100, 50], 200 / width)
    }
  )

  test("a picture placed on part of the page", () => {
    const image = pixels(100, 100, (x, y) => x >= 20 && x < 80 && y >= 20 && y < 80)
    const shape = fromImageData(image, { x: 100, y: 0, width: 50, height: 50 })
    near(boundsOf(trace(shape, page)), [110, 10, 140, 40], 0.5)
  })

  test("inside decides what counts", () => {
    const image = pixels(200, 100, () => true)
    for (let i = 0; i < 200 * 100; i++) if (i % 200 < 50 || i % 200 >= 150) image.data.fill(255, i * 4, i * 4 + 3)
    const inside = (r, g, b) => 1 - (r + g + b) / 765
    const [x0, , x1] = boundsOf(trace(fromImageData(image, { inside }), page))
    near([x0, x1], [50, 150], 0.5)
  })

  test("coverage is copied", () => {
    const coverage = { data: new Float32Array(5000).fill(1), width: 100, height: 50 }
    const shape = fromCoverage(coverage)
    coverage.data.fill(0)
    expect(trace(shape, page).lines.length).toBeGreaterThan(0)
  })

  test("an obstacle is stepped around", () => {
    const { lines } = trace(fromPolygons([box(20, 10, 180, 90)]), {
      ...page, obstacle: fromPolygons([circle(100, 50, 20)]),
    })
    for (const line of lines) for (const p of line.points) expect(distance(p, [100, 50])).toBeGreaterThan(19.8)
  })
})

describe("createTracer", () => {
  const shape = fromPolygons([circle(100, 100, 60)])
  const other = fromPolygons([box(50, 50, 150, 150)])
  const page = { width: 200, height: 200, spacing: 10 }

  test("gives the same as trace, whatever came before", () => {
    const tracer = createTracer()
    const calls = [
      [shape, page],
      [shape, { ...page, spacing: 7 }],
      [shape, { ...page, noise: { strength: 0.5 } }],
      [shape, { ...page, noise: { strength: 0.5 }, seed: 2 }],
      [shape, { ...page, from: { facing: 0 } }],
      [shape, { ...page, from: { facing: 90 } }],
      [shape, { ...page, from: { facing: 90, stopAtWalls: false } }],
      [shape, { ...page, from: { facing: 90, stopAtWalls: false }, obstacle: other }],
      [shape, { ...page, from: { facing: 90, stopAtWalls: false, obstacle: true }, obstacle: other }],
      [other, page],
      [other, { ...page, width: 300 }],
      [other, { ...page, resolution: 256 }],
      [shape, page],
    ]
    for (const [s, options] of calls) {
      expect(tracer.trace(s, options).toSVG()).toBe(trace(s, options).toSVG())
    }
  })

  test("measures a shape once", () => {
    const inside = vi.fn((_r, _g, _b, a) => a / 255)
    const data = new Uint8ClampedArray(400).fill(255)
    const image = fromImageData({ data, width: 10, height: 10 }, { inside })
    const tracer = createTracer()
    const first = tracer.trace(image, page)
    const second = tracer.trace(image, { ...page, spacing: 20 })
    expect(inside).toHaveBeenCalledTimes(100)
    expect(second.lines.length).toBeLessThan(first.lines.length)
  })
})

describe("toSVG", () => {
  const shape = fromPolygons([circle(100, 100, 60)])
  const drawing = trace(shape, { width: 200, height: 200, spacing: 20, draw: ["rings", "outline"] })

  test("groups lines by kind", () => {
    const svg = drawing.toSVG({ unit: "mm" })
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="200mm" height="200mm" viewBox="0 0 200 200"/)
    expect(svg.match(/<g id="(.*?)"/g)).toEqual(['<g id="rings"', '<g id="outline"'])
    expect(svg.match(/<path/g)).toHaveLength(drawing.lines.length)
  })

  test("styles each line, safely", () => {
    const svg = drawing.toSVG({
      stroke: (line) => (line.step ? "red" : `"><script>`),
      strokeWidth: (line) => 1 + line.depth,
      attributes: (line) => ({ "stroke-dasharray": line.step ? "4 2" : null }),
    })
    expect(svg).not.toContain("<script")
    expect(svg).toContain('stroke="red"')
    expect(svg).toContain('stroke-dasharray="4 2"')
  })
})

describe("mistakes are explained", () => {
  const shape = fromPolygons([circle(100, 100, 60)])
  const page = { width: 200, height: 200 }
  test.each([
    [{ width: 0 }, "width must be a number above 0, not 0."],
    [{ spacng: 3 }, 'options has no "spacng".'],
    [{ spacing: -1 }, "spacing must be a number above 0"],
    [{ hatch: { angel: 3 } }, 'hatch has no "angel".'],
    [{ hatch: { angle: 90 } }, "hatch.angle must be between -π/2 and π/2"],
    [{ draw: ["ring"] }, 'draw can\'t include "ring".'],
    [{ from: "sides" }, 'from must be "outline" or an object'],
    [{ from: { spread: 60 } }, "from.spread must be from 0 to π"],
    [{ from: {}, draw: "spiral" }, "A spiral needs closed rings"],
    [{ from: {}, smooth: 0.2 }, "smooth only works with"],
    [{ outside: {} }, "set from.stopAtWalls to false"],
    [{ from: { stopAtWalls: false }, outside: { draw: ["skeleton"] } }, "outside.draw can only have"],
    [{ gaps: { pen: "drift" } }, "gaps.pen must be a function"],
    [{ gaps: { end: 2 } }, "gaps.end must be from 0 to 1"],
    [{ obstacle: circle(0, 0, 5) }, "obstacle must come from fromPolygons"],
    [{ seed: 1.5 }, "seed must be a whole number"],
  ])("%o", (options, message) => {
    expect(() => trace(shape, { ...page, ...options })).toThrow(message)
  })

  test("shapes", () => {
    expect(() => trace(circle(0, 0, 5), page)).toThrow("shape must come from")
    expect(() => fromPolygons(circle(0, 0, 5))).toThrow("Put a single one in a list")
    expect(() => fromPolygons([[[0, NaN]]])).toThrow("polygons[0]")
    expect(() => fromImageData({ data: [1], width: 2, height: 2 })).toThrow("must hold 16 values, not 1")
    expect(() => trace(shape)).toThrow("width")
  })
})
