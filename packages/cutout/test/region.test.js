import { combine, polar, square } from "svgriddle"
import { describe, expect, test } from "vitest"
import { hatch, inset, merge } from "../src/index.js"
import { blob, circle, distanceToEdge, isInside, makeRandom, rect } from "./helpers.js"

const area = (loops) =>
  loops.reduce(
    (sum, loop) =>
      sum +
      loop.reduce((total, [x, y], i) => {
        const [nx, ny] = loop[(i + 1) % loop.length]
        return total + (x * ny - nx * y) / 2
      }, 0),
    0
  )

const rounded = (loops) =>
  loops.map((loop) => loop.map((p) => p.map((v) => Math.round(v * 1e6) / 1e6 + 0)).sort((a, b) => a[0] - b[0] || a[1] - b[1]))

const corners = (x, y, width, height) => rounded([rect(x, y, width, height)])[0]

const spots = (random, count) => Array.from({ length: count }, () => [random(-50, 50), random(-50, 50)])

/** A random shape that may cross itself, have holes and be in parts. */
const tangle = (random) =>
  Array.from({ length: Math.floor(random(1, 4)) }, () => blob(random, random(-20, 20), random(-20, 20)))

describe("merge", () => {
  test("leaves no line or points where two shapes shared an edge", () => {
    expect(rounded(merge([[rect(0, 0, 5, 10)], [rect(5, 0, 5, 10)]]))).toEqual([corners(0, 0, 10, 10)])
  })

  test("joins shapes that share only part of an edge", () => {
    const merged = merge([[rect(0, 0, 5, 10)], [rect(5, 3, 5, 2)]])
    expect(merged).toHaveLength(1)
    expect(merged[0]).toHaveLength(8)
    expect(area(merged)).toBeCloseTo(60)
  })

  test("fills overlaps, but keeps each shape's own holes", () => {
    const ring = [rect(0, 0, 10, 10), rect(3, 3, 4, 4)]
    expect(area(merge([[rect(0, 0, 10, 10)], [rect(5, 0, 10, 10)]]))).toBeCloseTo(150)
    const merged = merge([ring])
    expect(merged.map((loop) => Math.sign(area([loop])))).toEqual([1, -1])
    // A hole is only filled by another shape over it.
    expect(rounded(merge([ring, [rect(3, 3, 4, 4)]]))).toEqual([corners(0, 0, 10, 10)])
    expect(area(merge([ring, [rect(3, 3, 2, 4)]]))).toBeCloseTo(92)
  })

  test("keeps separate shapes, and those that touch at a corner, apart", () => {
    expect(merge([[rect(0, 0, 2, 2)], [rect(5, 0, 2, 2)]])).toHaveLength(2)
    expect(merge([[rect(0, 0, 2, 2)], [rect(2, 2, 2, 2)]])).toHaveLength(2)
    expect(merge([])).toEqual([])
    expect(merge([[]])).toEqual([])
  })

  test("joins a grid's cells back into the page", () => {
    const grid = combine([square({ cellWidth: 13, cellHeight: 17, rotation: 0.3 }), polar({ spokes: 9, spacing: 12 })], { width: 100, height: 80 })
    const merged = merge(grid.cells.map((cell) => cell.polygons()))
    expect(rounded(merged)).toEqual([corners(0, 0, 100, 80)])
  })

  test("matches a plain check of random shapes", () => {
    const random = makeRandom(7)
    for (let i = 0; i < 150; i++) {
      const shapes = Array.from({ length: Math.floor(random(1, 5)) }, () => tangle(random))
      const merged = merge(shapes)
      for (const spot of spots(random, 40)) {
        if (shapes.some((shape) => distanceToEdge(shape, spot) < 1e-3)) continue
        expect(isInside(merged, spot)).toBe(shapes.some((shape) => isInside(shape, spot)))
      }
      // Merging again changes nothing.
      expect(area(merge([merged]))).toBeCloseTo(area(merged), 3)
    }
  })
})

describe("inset", () => {
  test("shrinks an outline and widens its holes", () => {
    expect(rounded(inset([rect(0, 0, 10, 10)], 2))).toEqual([corners(2, 2, 6, 6)])
    const [outline, hole] = inset([rect(0, 0, 20, 20), rect(8, 8, 4, 4)], 1)
    expect(rounded([outline])).toEqual([corners(1, 1, 18, 18)])
    expect(-area([hole])).toBeCloseTo(4 * 4 + 4 * 4 + Math.PI, 1)
  })

  test("grows with round corners", () => {
    expect(area(inset([rect(0, 0, 10, 10)], -2))).toBeCloseTo(100 + 80 + Math.PI * 4, 0)
  })

  test("splits a shape at its narrow parts, and vanishes when nothing is left", () => {
    const dumbbell = [[[0, 0], [10, 0], [10, 4], [20, 4], [20, 0], [30, 0], [30, 10], [20, 10], [20, 6], [10, 6], [10, 10], [0, 10]]]
    expect(inset(dumbbell, 0.5)).toHaveLength(1)
    expect(inset(dumbbell, 1.5)).toHaveLength(2)
    expect(inset(dumbbell, 5)).toEqual([])
    expect(inset(dumbbell, 6)).toEqual([])
    expect(inset([circle(0, 0, 10)], 40)).toEqual([])
  })

  test("closes gaps when it grows", () => {
    expect(inset([rect(0, 0, 4, 4), rect(6, 0, 4, 4)], -1.5)).toHaveLength(1)
    expect(inset([rect(0, 0, 20, 20), rect(8, 8, 4, 4)], -3)).toHaveLength(1)
  })

  test("0 only tidies", () => {
    expect(rounded(inset([rect(0, 0, 10, 10)], 0))).toEqual([corners(0, 0, 10, 10)])
  })

  test("doesn't mind which way loops go, and changes nothing passed in", () => {
    const shape = [rect(0, 0, 10, 10).reverse(), rect(4, 4, 2, 2)]
    const before = structuredClone(shape)
    expect(area(inset(shape, 1))).toBeCloseTo(64 - (4 + 8 + Math.PI), 1)
    expect(shape).toEqual(before)
  })

  test("matches the real distance for random shapes", () => {
    const random = makeRandom(11)
    for (let i = 0; i < 200; i++) {
      const shape = tangle(random)
      const distance = random(-6, 6)
      const moved = inset(shape, distance)
      for (const spot of spots(random, 40)) {
        const depth = distanceToEdge(shape, spot) * (isInside(shape, spot) ? 1 : -1)
        // Curves are made of straight lines, so allow for those.
        if (Math.abs(depth - distance) < 0.03) continue
        expect(isInside(moved, spot)).toBe(depth > distance)
      }
    }
  })

  test("the result can be hatched", () => {
    expect(hatch(inset([rect(0, 0, 10, 10)], 2), { spacing: 1, anchor: [0, 0] })).toHaveLength(6)
  })
})

test("explains what's wrong", () => {
  expect(() => merge([rect(0, 0, 1, 1)])).toThrow(/shapes\[0\] must be a list of loops/)
  expect(() => merge(3)).toThrow(/list of shapes/)
  expect(() => inset(rect(0, 0, 1, 1), 1)).toThrow(/list of loops/)
  expect(() => inset([rect(0, 0, 1, 1)])).toThrow(/distance must be a finite number/)
})
