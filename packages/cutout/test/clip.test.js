import { fromPolygons, trace } from "contourist"
import { combine, hexagonal, polar, square } from "svgriddle"
import { describe, expect, test } from "vitest"
import { clip } from "../src/index.js"
import { blob, circle, distanceToEdge, inkLength, isInside, makeRandom, open, rect, ring, samples, tidy } from "./helpers.js"

const box = [rect(0, 0, 10, 10)]
/** A U that opens down the page. */
const u = [[[0, 0], [10, 0], [10, 10], [7, 10], [7, 3], [3, 3], [3, 10], [0, 10]]]

describe("keeping the inside", () => {
  test("cuts a line exactly where it crosses", () => {
    expect(tidy(clip([open([-5, 6], [15, 6])], u))).toEqual([open([0, 6], [3, 6]), open([7, 6], [10, 6])])
  })

  test("keeps points along the way, and adds none where nothing changes", () => {
    expect(tidy(clip([open([-2, 1], [5, 2], [12, 1])], box))[0].points).toHaveLength(3)
    // The two boxes share an edge, which the line crosses without leaving.
    const pair = [rect(0, 0, 5, 10), rect(5, 0, 5, 10)]
    expect(tidy(clip([open([-1, 5], [11, 5])], pair))).toEqual([open([0, 5], [10, 5])])
  })

  test("leaves lines that are all inside alone, even closed or very short ones", () => {
    const lines = [ring([1, 1], [9, 1], [9, 9]), open([2, 2], [2.01, 2])]
    expect(clip(lines, box)).toEqual(lines)
  })

  test("joins a cut closed line back up at its start", () => {
    const loop = ring([5, 2], [15, 2], [15, 8], [5, 8])
    expect(tidy(clip([loop], box))).toEqual([open([10, 8], [5, 8], [5, 2], [10, 2])])
    // A start that's cut off has nothing to join.
    expect(tidy(clip([ring([15, 2], [15, 8], [5, 8], [5, 2])], box))).toEqual([
      open([10, 8], [5, 8], [5, 2], [10, 2]),
    ])
  })

  test("leaves holes empty", () => {
    const lines = clip([open([-1, 5], [11, 5])], [...box, rect(3, 3, 4, 4)])
    expect(tidy(lines)).toEqual([open([0, 5], [3, 5]), open([7, 5], [10, 5])])
  })

  test("ignores a line that only touches a corner", () => {
    expect(clip([open([5, 15], [15, 5])], box, { minLength: 0 })).toEqual([])
  })

  test("drops short pieces", () => {
    const nick = [open([-1, 5], [0.1, 5])]
    expect(clip(nick, box)).toEqual([])
    expect(clip(nick, box, { minLength: 0 })).toHaveLength(1)
  })
})

describe("keeping the outside", () => {
  test("keeps the other parts", () => {
    const lines = clip([open([-5, 6], [15, 6]), ring([1, 1], [2, 1], [2, 2])], u, { keep: "outside" })
    expect(tidy(lines)).toEqual([open([-5, 6], [0, 6]), open([3, 6], [7, 6]), open([10, 6], [15, 6])])
  })

  test("a line that touches a corner stays whole", () => {
    const line = open([5, 15], [15, 5])
    expect(clip([line], box, { keep: "outside" })).toEqual([line])
  })

  test("an empty shape has no inside", () => {
    const lines = [open([0, 0], [5, 5])]
    expect(clip(lines, [])).toEqual([])
    expect(clip(lines, [], { keep: "outside" })).toEqual(lines)
  })
})

describe("lines along an edge", () => {
  test("count as inside", () => {
    const along = open([-5, 10], [15, 10])
    expect(tidy(clip([along], box))).toEqual([open([0, 10], [10, 10])])
    expect(tidy(clip([along], box, { keep: "outside" }))).toEqual([open([-5, 10], [0, 10]), open([10, 10], [15, 10])])
    const outline = ring(...box[0])
    expect(clip([outline], box)).toEqual([outline])
    expect(clip([outline], box, { keep: "outside" })).toEqual([])
  })

  test("at any angle and size, despite rounding", () => {
    const random = makeRandom(3)
    for (const size of [1e-3, 1, 1e4]) {
      for (let i = 0; i < 30; i++) {
        const loop = blob(random, 30, 30).map((p) => p.map((v) => v * size))
        const n = loop.length
        const at = Math.floor(random(0, n))
        const [a, b] = [loop[at], loop[(at + 1) % n]]
        const point = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        const part = open(point(0.1), point(1 / 3), point(0.9))
        expect(clip([part], [loop], { minLength: 0 })).toEqual([part])
        expect(clip([part], [loop], { minLength: 0, keep: "outside" })).toEqual([])
      }
    }
  })
})

test("inside and outside add up to the whole, and never stray", () => {
  const random = makeRandom(1)
  for (let i = 0; i < 60; i++) {
    const shape = [blob(random, 25, 25), blob(random, 32, 30)]
    const lines = Array.from({ length: 8 }, (_, k) => ({
      points: Array.from({ length: 6 }, () => [random(0, 55), random(0, 55)]),
      closed: k % 2 === 0,
    }))
    const inside = clip(lines, shape, { minLength: 0 })
    const outside = clip(lines, shape, { minLength: 0, keep: "outside" })
    expect(inkLength(inside) + inkLength(outside)).toBeCloseTo(inkLength(lines), 3)
    for (const [kept, want] of [[inside, true], [outside, false]])
      for (const p of samples(kept))
        if (distanceToEdge(shape, p) > 1e-4) expect(isInside(shape, p)).toBe(want)
  }
})

describe("with the other packages", () => {
  const page = { width: 200, height: 200 }
  const grid = combine([square({ cellWidth: 30, cellHeight: 30, rotation: 20 }), polar({ rings: 4, spacing: 20, spokes: 7 })], page)

  test("neighbouring cells make one shape, without cuts between them", () => {
    const all = grid.cells.flatMap((cell) => cell.polygons())
    const lines = Array.from({ length: 60 }, (_, i) => open([3, 5 + i * 3], [197, 190 - i * 2.9]))
    expect(clip(lines, all)).toEqual(lines)
  })

  test("a straight-edged cell keeps its own outline from the grid", () => {
    const hexagons = combine([hexagonal({ side: 20, rotation: 0.3 })], page)
    // Leave out the slivers at the edge of the page, which are shorter than minLength.
    for (const cell of hexagons.cells.filter(({ area }) => area > 1)) {
      const [outline] = cell.polygons()
      const kept = clip(hexagons.strokeLines(), cell.polygons())
      expect(inkLength(kept)).toBeCloseTo(inkLength([ring(...outline)]), 2)
    }
  })

  test("a contour ring can be the shape", () => {
    const { lines } = trace(fromPolygons([circle(100, 100, 60)]), { ...page, spacing: 10 })
    const rings = lines.filter(({ step }) => step === 2)
    const [cut] = clip([open([0, 100], [200, 100])], rings)
    expect(inkLength([cut])).toBeCloseTo(80, 0)
  })
})

test("what's passed in isn't changed or shared", () => {
  const line = open([1, 1], [2, 2])
  const [out] = clip([line], box)
  out.points[0][0] = 99
  expect(line).toEqual(open([1, 1], [2, 2]))
})

test("mistakes are explained", () => {
  const line = [[0, 0], [5, 5]]
  expect(() => clip(["M0 0"], box)).toThrow(/strokeLines/)
  expect(() => clip([line], ["M0 0"])).toThrow(/polygons\(\)/)
  expect(() => clip(line, box)).toThrow(TypeError)
  expect(() => clip([line], box[0])).toThrow("Put a single one in a list")
  expect(() => clip([line], ring(...box[0]))).toThrow("Put a single one in a list")
  expect(() => clip([line], [open(...box[0])])).toThrow("open line")
  expect(() => clip([line], [[[0, NaN]]])).toThrow("shape[0]")
  expect(() => clip([line], box, { keep: "middle" })).toThrow('keep must be "inside"')
  expect(() => clip([line], box, { minLength: -1 })).toThrow("minLength")
  expect(() => clip([line], box, { kept: "inside" })).toThrow('no "kept"')
})
