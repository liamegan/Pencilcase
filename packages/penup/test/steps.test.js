import { describe, expect, test } from "vitest"
import { dedupe, join, order, simplify } from "../src/index.js"
import { PointGrid } from "../src/point-grid.js"
import { travelOf } from "../src/order.js"
import {
  circle,
  hatch,
  inkDistance,
  inkLength,
  makeRandom,
  open,
  rect,
  reversed,
  ring,
  segmentSet,
} from "./helpers.js"

const home = [0, 0]
const length = (line) => inkLength([line])

describe("lines", () => {
  test("can be lists of points or objects", () => {
    const points = [[0, 0], [5, 0], [5, 5]]
    expect(simplify([points])).toEqual([open(...points)])
    expect(simplify([{ points }])).toEqual([open(...points)])
    expect(simplify(new Set([{ points, closed: true, depth: 3 }]))).toEqual([ring(...points)])
  })

  test("lose a closed line's repeated point, and anything too short to draw", () => {
    expect(simplify([ring([0, 0], [5, 0], [5, 5], [0, 0])])).toEqual([ring([0, 0], [5, 0], [5, 5])])
    expect(simplify([ring([0, 0], [5, 0])])).toEqual([open([0, 0], [5, 0])])
    expect(simplify([[], [[1, 1]]])).toEqual([])
  })

  test("are copied", () => {
    const line = open([0, 0], [5, 0])
    for (const step of [simplify, dedupe, join, order]) {
      const [out] = step([line])
      out.points[0][0] = 99
      out.points.push([1, 1])
    }
    expect(line).toEqual(open([0, 0], [5, 0]))
  })

  test("say what's wrong with them", () => {
    expect(() => order(["M0 0L1 1"])).toThrow(/strokeLines/)
    expect(() => order("M0 0")).toThrow(TypeError)
    expect(() => order(undefined)).toThrow(TypeError)
    expect(() => order([{ closed: true }])).toThrow(/lines\[0\]/)
    expect(() => order([[[0, 0], [NaN, 1]]])).toThrow(/at 1/)
    // One line, not in a list.
    expect(() => order([[0, 0], [1, 1]])).toThrow(TypeError)
  })
})

describe("simplify", () => {
  const random = makeRandom(1)
  const wiggle = (closed) => {
    const points = Array.from({ length: 400 }, (_, i) => {
      const a = (i / 400) * Math.PI * 2
      const r = 10 + Math.sin(a * 5) * 2 + random.range(-0.05, 0.05)
      return closed ? [Math.cos(a) * r, Math.sin(a) * r] : [i * 0.1, r]
    })
    return { points, closed }
  }

  test.each([true, false])("keeps every point within the tolerance: closed %s", (closed) => {
    const line = wiggle(closed)
    for (const tolerance of [0.01, 0.05, 0.3]) {
      const [out] = simplify([line], tolerance)
      expect(out.closed).toBe(closed)
      expect(out.points.length).toBeLessThan(line.points.length)
      expect(inkDistance([line], [out])).toBeLessThanOrEqual(tolerance + 1e-9)
      expect(out.points[0]).toEqual(line.points[0])
      if (!closed) expect(out.points.at(-1)).toEqual(line.points.at(-1))
    }
  })

  test("leaves only the corners of straight runs", () => {
    const points = []
    for (let i = 0; i < 10; i++) points.push([i, 0])
    for (let i = 0; i < 10; i++) points.push([10, i])
    for (let i = 0; i < 10; i++) points.push([10 - i, 10])
    for (let i = 0; i < 10; i++) points.push([0, 10 - i])
    expect(simplify([ring(...points)], 1e-9)).toEqual([rect(0, 0, 10, 10)])
  })

  test("doesn't collapse thin rings", () => {
    const sliver = ring([0, 0], [10, 0.001], [20, 0])
    expect(simplify([sliver], 0.1)).toEqual([sliver])
  })

  test("needs a tolerance of 0 or more", () => {
    expect(() => simplify([], -1)).toThrow(RangeError)
  })
})

describe("dedupe", () => {
  test("keeps one copy of a repeated line, in either direction", () => {
    const circled = circle(20, 20, 8)
    for (const again of [circled, reversed(circled), circle(20, 20, 8.01)])
      expect(dedupe([circled, again])).toEqual([circled])
    const line = open([0, 0], [5, 2], [12, 2])
    expect(dedupe([line, reversed(line)])).toEqual([line])
  })

  test("keeps only the new part of an overlap", () => {
    const out = dedupe([open([0, 0], [10, 0]), open([5, 0], [15, 0])])
    expect(out).toHaveLength(2)
    expect(Math.abs(out[1].points[0][0] - 10)).toBeLessThan(0.06)
    expect(out[1].points.at(-1)).toEqual([15, 0])
  })

  test("draws an edge two squares share once", () => {
    const squares = [rect(0, 0, 10, 10), rect(10, 0, 10, 10)]
    const out = dedupe(squares)
    expect(inkLength(out)).toBeCloseTo(70, 1)
    expect(inkDistance(squares, out)).toBeLessThan(0.06)
  })

  test("removes an overlap across a closed line's first point", () => {
    // The square starts halfway down the edge that's already drawn.
    const square = ring([10, 5], [10, 10], [20, 10], [20, 0], [10, 0])
    const out = dedupe([open([10, 0], [10, 10]), square])
    expect(out).toHaveLength(2)
    expect(length(out[1])).toBeCloseTo(30, 1)
  })

  test("drops the way back of a line that doubles back", () => {
    const hairpin = open([0, 0], [10, 0], [0, 0.01], [0, 5])
    const out = dedupe([hairpin])
    expect(inkLength(out)).toBeLessThan(15.5)
    expect(inkDistance([hairpin], out)).toBeLessThan(0.06)
    const dense = open(
      ...Array.from({ length: 201 }, (_, i) => (i <= 100 ? [i * 0.1, 0] : [(200 - i) * 0.1, 0.02]))
    )
    expect(inkLength(dedupe([dense]))).toBeLessThan(10.5)
  })

  test("never cuts lines that cross, or parallel lines a pen apart", () => {
    // Lines crossing at 2 degrees are within the tolerance for nearly 3 mm.
    const rise = 20 * Math.tan(Math.PI / 90)
    const lines = [
      ...hatch(0, 0, 30, 1, 0),
      ...hatch(0, 0, 30, 1, Math.PI / 2),
      ...hatch(0, 0, 30, 1, Math.PI / 4),
      ...hatch(0, 0, 30, 0.3, 0.1),
      open([0, 40], [40, 40]),
      open([0, 40 - rise], [40, 40 + rise]),
    ]
    expect(dedupe(lines)).toEqual(lines)
  })

  test("leaves smooth curves and tight waves as they are", () => {
    const spiral = open(
      ...Array.from({ length: 4000 }, (_, i) => {
        const a = i * 0.01
        return [30 + Math.cos(a) * (2 + a * 0.4), 30 + Math.sin(a) * (2 + a * 0.4)]
      })
    )
    expect(dedupe([spiral])).toEqual([spiral])
    // Its flanks are closer together than the tolerance.
    const wave = open(
      ...Array.from({ length: 4000 }, (_, i) => [i * 0.005, 0.4 * Math.sin(i * 0.3)])
    )
    expect(inkLength(dedupe([wave]))).toBeGreaterThan(0.99 * inkLength([wave]))
  })

  test("only removes overlaps worth a pen lift", () => {
    const base = open([0, 0], [20, 0])
    const touch = open([2, 3], [5, 0.02], [5.6, 0.02], [8.6, 3])
    expect(dedupe([base, touch])).toEqual([base, touch])
    expect(dedupe([base, touch], { minOverlap: 0.3 })).toHaveLength(3)
  })

  test("checks its options", () => {
    expect(() => dedupe([], { tolerance: 0 })).toThrow(RangeError)
    expect(() => dedupe([], { minOverlap: -1 })).toThrow(RangeError)
    expect(() => dedupe([], { overlap: 1 })).toThrow(/tolerance, minOverlap/)
  })
})

describe("join", () => {
  /** Cuts a line into pieces that share their ends. */
  const cut = ({ points, closed }, size) => {
    const all = closed ? [...points, points[0]] : points
    const out = []
    for (let i = 0; i < all.length - 1; i += size - 1) out.push(open(...all.slice(i, i + size)))
    return out
  }

  test("puts shuffled pieces back together, whichever way they face", () => {
    const random = makeRandom(2)
    const wave = open(...Array.from({ length: 200 }, (_, i) => [i * 0.5, Math.sin(i / 5) * 4]))
    const pieces = random
      .shuffle(cut(wave, 7))
      .map((piece) => (random.value() < 0.5 ? piece : reversed(piece)))
    const out = join(pieces)
    expect(out).toHaveLength(1)
    expect(out[0].points).toHaveLength(200)
    expect(segmentSet(out)).toEqual(segmentSet([wave]))
  })

  test("closes a ring cut into pieces", () => {
    const circled = circle(20, 20, 10)
    const out = join(makeRandom(3).shuffle(cut(circled, 5)))
    expect(out).toHaveLength(1)
    expect(out[0].closed).toBe(true)
    expect(segmentSet(out)).toEqual(segmentSet([circled]))
  })

  test("bridges gaps up to the tolerance", () => {
    const a = open([0, 0], [10, 0])
    const far = open([10.1, 0], [20, 0])
    expect(join([a, open([10.04, 0], [20, 0])])).toHaveLength(1)
    expect(join([a, far])).toHaveLength(2)
    expect(join([a, far], 0.2)).toHaveLength(1)
    expect(join([a, open([10, 0], [20, 0])], 0)).toHaveLength(1)
    expect(() => join([], -1)).toThrow(RangeError)
  })

  test("leaves closed lines alone, and takes the nearest end where several meet", () => {
    const circled = circle(50, 50, 5)
    expect(join([open([0, 0], [10, 0]), circled])).toEqual([circled, open([0, 0], [10, 0])])
    const star = join([
      open([0, 0], [10, 0]),
      open([10.01, 0], [20, 0]),
      open([10, 0], [10, 10]),
    ])
    expect(star).toEqual([open([0, 0], [10, 0], [10, 10]), open([10.01, 0], [20, 0])])
  })
})

describe("order", () => {
  test("cuts travel without changing what's drawn", () => {
    const random = makeRandom(4)
    const lines = Array.from({ length: 600 }, () => {
      const [x, y, a] = [random.range(10, 200), random.range(10, 287), random.range(0, 7)]
      return open([x, y], [x + Math.cos(a) * 3, y + Math.sin(a) * 3])
    })
    const out = order(lines)
    expect(segmentSet(out)).toEqual(segmentSet(lines))
    expect(travelOf(out, home)).toBeLessThan(travelOf(lines, home) / 8)
  })

  test("draws hatching back and forth", () => {
    const lines = Array.from({ length: 20 }, (_, i) => open([0, i], [30, i]))
    const out = order(makeRandom(5).shuffle(lines))
    expect(out.map(({ points }) => points[0])).toEqual(lines.map((_, i) => [i % 2 ? 30 : 0, i]))
  })

  test("starts closed lines at their nearest point, unless told not to", () => {
    const rings = [circle(50, 50, 10), circle(80, 50, 10)].map(reversed)
    const out = order(rings, { home: [66, 80] })
    expect(segmentSet(out)).toEqual(segmentSet(rings))
    expect(out.every(({ closed }) => closed)).toBe(true)
    expect(travelOf(out, [66, 80])).toBeLessThan(travelOf(rings, [66, 80]))
    const fixed = order(rings, { rotateClosed: false })
    expect(fixed.map(({ points }) => points[0])).toEqual(rings.map(({ points }) => points[0]))
  })

  test("copes with nothing, and with a far-off home", () => {
    expect(order([])).toEqual([])
    const lines = [open([0, 0], [1, 0]), open([5, 0], [6, 0])]
    expect(order(lines, { home: [1e9, 0] })).toEqual(lines.map(reversed).reverse())
  })

  test("checks its options", () => {
    expect(() => order([], { home: 5 })).toThrow(TypeError)
    expect(() => order([], { rotateClosed: 1 })).toThrow(TypeError)
    expect(() => order([], { start: [0, 0] })).toThrow(/rotateClosed, home/)
  })
})

describe("PointGrid", () => {
  // Spread out, along a line, and all in one place.
  test.each([[100, 60], [0, 60], [0, 0]])("finds what a full search does: %d by %d", (w, h) => {
    const random = makeRandom(6)
    const points = Array.from({ length: 300 }, () => [random.range(0, w), random.range(0, h)])
    const grid = new PointGrid(points)
    const left = new Set(points.keys())
    while (left.size) {
      const from = [random.range(-30, 130), random.range(-30, 90)]
      const far = (i) => Math.hypot(points[i][0] - from[0], points[i][1] - from[1])
      let best = -1
      for (const i of left) if (best < 0 || far(i) < far(best)) best = i
      expect(grid.nearest(from)).toBe(best)
      if (far(best) > 0) expect(grid.nearest(from, far(best) * 0.99)).toBe(-1)
      grid.remove(best)
      left.delete(best)
    }
    expect(grid.size).toBe(0)
    expect(grid.nearest([0, 0])).toBe(-1)
  })
})
