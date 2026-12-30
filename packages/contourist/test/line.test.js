import { describe, expect, test } from "vitest"
import { Line, fromPolygons, trace } from "../src/index.js"
import { box, circle, crossings, distance } from "./helpers.js"

const straight = new Line([[0, 0], [100, 0]])
const square = new Line(box(0, 0, 100, 100), { closed: true })
// Anticlockwise on screen, so that the normal points to the middle.
const round = new Line(circle(100, 100, 50, 90).reverse(), { closed: true })
const radius = (p) => distance(p, [100, 100])

describe("position and direction", () => {
  test("on a circle", () => {
    expect(round.length).toBeCloseTo(Math.PI * 100, 0)
    for (const { x, y, tangent, normal, curvature } of round.every(3)) {
      const r = radius([x, y])
      expect(r).toBeGreaterThan(49.9)
      // Normals point to the middle, and tangents are square to them.
      expect(normal[0]).toBeCloseTo((100 - x) / r, 3)
      expect(normal[1]).toBeCloseTo((100 - y) / r, 3)
      expect(tangent[0] * normal[0] + tangent[1] * normal[1]).toBeCloseTo(0)
      expect(curvature).toBeCloseTo(1 / 50, 3)
    }
  })

  test("the direction turns smoothly between points", () => {
    const angles = round.every(0.5).map((p) => p.angle)
    const steps = angles.slice(1).map((a, i) => Math.abs(((a - angles[i] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI))
    expect(Math.max(...steps)).toBeLessThan(0.0122)
  })

  test("on a straight line", () => {
    expect(straight.at(25)).toEqual({
      x: 25, y: 0, along: 25, tangent: [1, 0], normal: [0, -1], angle: 0, curvature: -0,
    })
  })

  test("corners stay sharp, and a span rounds them off", () => {
    expect(square.at(99.9).angle).toBeCloseTo(0)
    expect(square.at(100.1).angle).toBeCloseTo(Math.PI / 2)
    expect(square.at(100, 20).angle).toBeCloseTo(Math.PI / 4)
    expect(Math.abs(square.at(100, 20).curvature)).toBeCloseTo(Math.PI / 2 / 20)
  })

  test("past the ends", () => {
    expect(straight.point(110, 5)).toEqual([110, -5])
    expect(straight.point(-10)[0]).toBe(-10)
    expect(square.at(405).x).toBeCloseTo(5)
    expect(square.at(-5).y).toBeCloseTo(5)
  })

  test("every shares out an open line and closes up a closed one", () => {
    expect(new Line([[0, 0], [105, 0]]).every(10).map((p) => p.x)).toEqual(
      [2.5, 12.5, 22.5, 32.5, 42.5, 52.5, 62.5, 72.5, 82.5, 92.5, 102.5]
    )
    expect(square.every(30)).toHaveLength(13)
  })

  test("normals point the way lines step", () => {
    const shape = fromPolygons([circle(100, 100, 60)])
    const page = { width: 200, height: 200, spacing: 10 }
    for (const line of trace(shape, page).lines) {
      const { x, y, normal } = line.at(line.length / 3)
      expect(radius([x + normal[0], y + normal[1]])).toBeLessThan(radius([x, y]))
    }
    const from = { facing: 0, spread: Math.PI / 3, stopAtWalls: false }
    const waves = trace(fromPolygons([box(50, 50, 150, 90)]), { ...page, from }).lines
    let checked = 0
    for (const line of waves) {
      const below = line.nearest(100, 50 + line.distance)
      // Some lines at each step are behind the side.
      if (Math.abs(below.across) > 1) continue
      expect(line.at(below.along).normal[1]).toBeCloseTo(1, 1)
      checked++
    }
    expect(checked).toBeGreaterThan(8)
  })
})

describe("nearest", () => {
  test("finds the place, and which side", () => {
    expect(straight.nearest(30, -8)).toEqual({ x: 30, y: 0, along: 30, across: 8 })
    expect(straight.nearest(30, 8).across).toBe(-8)
    expect(round.nearest(100, 100).across).toBeCloseTo(50, 0)
  })

  test("undoes point", () => {
    for (let along = 5; along < round.length; along += 17) {
      const back = round.nearest(...round.point(along, 12))
      expect(back.along).toBeCloseTo(along, 0)
      expect(back.across).toBeCloseTo(12, 1)
    }
  })
})

describe("place", () => {
  const xs = (items) => items.map((p) => +p.x.toFixed(3))

  test("aligns", () => {
    const widths = [10, 20, 10]
    expect(xs(straight.place(widths))).toEqual([5, 20, 35])
    expect(xs(straight.place(widths, { gap: 5 }))).toEqual([5, 25, 45])
    expect(xs(straight.place(widths, { align: "center" }))).toEqual([35, 50, 65])
    expect(xs(straight.place(widths, { align: "end" }))).toEqual([65, 80, 95])
    expect(xs(straight.place(widths, { align: "justify" }))).toEqual([5, 50, 95])
    expect(xs(straight.place(widths, { from: 50 }))).toEqual([55, 70, 85])
  })

  test("leaves out what doesn't fit", () => {
    expect(straight.place([40, 40, 40]).map((p) => p.index)).toEqual([0, 1])
    expect(straight.place([])).toEqual([])
  })

  test("repeats until it's full", () => {
    expect(straight.place([10, 20], { repeat: true }).map((p) => p.index)).toEqual([0, 1, 0, 1, 0, 1, 0])
    expect(square.place([10], { repeat: true, align: "justify" })).toHaveLength(40)
    expect(() => straight.place([0], { repeat: true })).toThrow("more than 0")
  })

  test("follows the bend, and gives a transform", () => {
    for (const { x, y, normal, transform, angle } of round.place(Array(20).fill(8), { across: 5 })) {
      expect(radius([x, y])).toBeCloseTo(45, 0)
      expect(normal[0]).toBeCloseTo((100 - x) / radius([x, y]), 2)
      expect(transform).toBe(`translate(${+x.toFixed(3)} ${+y.toFixed(3)}) rotate(${+((angle * 180) / Math.PI).toFixed(3)})`)
    }
  })

  test("skips bends that are too tight", () => {
    const placed = square.place(Array(30).fill(10), { maxTurn: Math.PI / 6 })
    expect(placed.length).toBeGreaterThan(25)
    for (const { along } of placed) {
      const toCorner = Math.abs(along - Math.round(along / 100) * 100)
      expect(toCorner).toBeGreaterThanOrEqual(5 - 1e-6)
    }
  })
})

describe("warp", () => {
  test("is flat on a straight line, with y up the normal", () => {
    expect(straight.warp([[[10, 0], [20, -5]]])).toEqual([[[10, 0], [20, -5]]])
    expect(straight.warp([[[0, 0], [5, 0]]], { along: 10, across: 2, scale: 2 })).toEqual([[[10, -2], [20, -2]]])
  })

  test("bends straight edges round a circle", () => {
    const [line] = round.warp([[[0, -10], [round.length, -10]]])
    expect(line.length).toBeGreaterThan(20)
    for (const p of line) expect(Math.abs(radius(p) - 40)).toBeLessThan(0.15)
    const middles = line.slice(1).map((p, i) => [(p[0] + line[i][0]) / 2, (p[1] + line[i][1]) / 2])
    for (const p of middles) expect(Math.abs(radius(p) - 40)).toBeLessThan(0.2)
  })

  test("works backwards and closes outlines", () => {
    const forwards = round.warp([[[0, -5], [80, -5]]])[0]
    const backwards = round.warp([[[80, -5], [0, -5]]])[0]
    expect(distance(forwards[0], backwards[backwards.length - 1])).toBeLessThan(1e-9)
    const [outline] = round.warp([[[0, 0], [60, 0], [60, -10], [0, -10]]], { closed: true })
    const along = outline.filter((p) => Math.abs(radius(p) - 50) < 0.1)
    const inner = outline.filter((p) => Math.abs(radius(p) - 40) < 0.1)
    expect(along.length).toBeGreaterThan(4)
    expect(inner.length).toBeGreaterThan(4)
  })
})

describe("slice, offset and reversed", () => {
  test("slice", () => {
    expect(straight.slice(20, 50).points).toEqual([[20, 0], [50, 0]])
    expect(straight.slice(-20, 500).length).toBe(100)
    expect(straight.slice(50, 50)).toBe(null)
    const part = square.slice(350, 450)
    expect(part.length).toBeCloseTo(100)
    expect(part.points).toEqual([[0, 50], [0, 0], [50, 0]])
    expect(part.start).toBeCloseTo(350)
    expect(part.whole).toBe(square)
    expect(part.slice(10, 20).start).toBeCloseTo(360)
  })

  test("offset keeps corners square", () => {
    // The square runs clockwise, so its normals point out.
    const out = square.offset(10)
    expect(out.closed).toBe(true)
    expect(out.length).toBeCloseTo(480)
    expect(square.offset(-10).length).toBeCloseTo(320)
    expect(square.offset(-51)).toBe(null)
    expect(straight.offset(5).points).toEqual([[0, -5], [100, -5]])
  })

  test("offset stays round", () => {
    const coarse = new Line(circle(100, 100, 10, 12), { closed: true })
    const out = coarse.offset(50)
    const middles = out.every(3).map(({ x, y }) => radius([x, y]))
    expect(Math.min(...middles)).toBeGreaterThan(59)
    expect(Math.max(...middles)).toBeLessThan(60.1)
  })

  test("offset cuts out loops at tight bends, to a point", () => {
    // Too tight for 12 at the tip, where both sides should meet in the middle.
    const vee = Array.from({ length: 81 }, (_, i) => [i, Math.sqrt((i - 40) ** 2 + 9)])
    const line = new Line(vee)
    const inner = line.offset(-12)
    const tips = inner.points.filter(([x]) => Math.abs(x - 40) < 0.01)
    expect(tips).toHaveLength(1)
    expect(tips[0][1]).toBe(Math.min(...inner.points.map(([, y]) => y)))
    expect(Math.abs(line.nearest(...tips[0]).across)).toBeCloseTo(12, 1)
  })

  test("offset lines never cross themselves", () => {
    const wave = Array.from({ length: 200 }, (_, i) => [i, 20 * Math.sin(i / 8)])
    const line = new Line(wave)
    for (const across of [5, 15, 25, -15]) {
      const moved = line.offset(across)
      expect(crossings([moved])).toBe(0)
      for (const [x, y] of moved.points) {
        expect(Math.abs(line.nearest(x, y).across)).toBeGreaterThan(Math.abs(across) * 0.99)
      }
    }
  })

  test("reversed turns the normal round, and keeps track of its place", () => {
    expect(straight.reversed().at(10).x).toBe(90)
    expect(straight.reversed().at(10).normal[1]).toBe(1)
    const part = square.slice(120, 150).reversed()
    const at = part.whole.at(part.start)
    expect(distance([at.x, at.y], part.points[0])).toBeLessThan(1e-6)
    expect(part.reversed().start).toBeCloseTo(120)
  })

  test("copies keep their details", () => {
    const line = new Line([[0, 0], [9, 0]], { kind: "rings", step: 3, depth: 0.5, gap: 7, side: "inside" })
    for (const copy of [line.reversed(), line.slice(1, 2), line.offset(1)])
      expect(copy).toMatchObject({ kind: "rings", step: 3, depth: 0.5, gap: 7, side: "inside" })
  })
})

test("lines can be made from any points", () => {
  expect(new Line([[0, 0], [1, 0], [1, 1], [0, 0]])).toMatchObject({ closed: true })
  expect(new Line([[0, 0], [1, 0]]).path()).toBe("M0 0L1 0")
  expect(square.path()).toBe("M0 0L100 0L100 100L0 100Z")
  expect(() => new Line([[0, 0]])).toThrow("at least two different points")
  expect(() => new Line([[0, 0], [0, 0]])).toThrow("at least two different points")
  expect(() => new Line([[0, 0], [1]])).toThrow("points[1]")
  expect(() => new Line([[0, 0], [1, 1]], { colour: 1 })).toThrow('info has no "colour"')
})
