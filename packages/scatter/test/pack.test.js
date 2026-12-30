import { describe, expect, it } from "vitest"
import { toSVG } from "@liamegan1/easel"
import { pack } from "@liamegan1/scatter"

const box = [[0, 0], [100, 0], [100, 60], [0, 60]]
const hole = [[30, 20], [60, 20], [60, 45], [30, 45]]

/** The least space between any two circles. */
const tightest = (circles) => {
  let least = Infinity
  circles.forEach((a, i) => {
    for (const b of circles.slice(i + 1)) {
      const apart = Math.hypot(a.centre[0] - b.centre[0], a.centre[1] - b.centre[1])
      least = Math.min(least, apart - a.radius - b.radius)
    }
  })
  return least
}

describe("pack", () => {
  it("doesn't overlap circles, and keeps to the sizes given", () => {
    const circles = pack([box], { min: 1, max: 10 })
    expect(circles.length).toBeGreaterThan(80)
    expect(tightest(circles)).toBeGreaterThanOrEqual(-1e-9)
    expect(Math.min(...circles.map((c) => c.radius))).toBeGreaterThanOrEqual(1)
    expect(Math.max(...circles.map((c) => c.radius))).toBeLessThanOrEqual(10)
  })

  it("leaves the gap between circles, and at the edge", () => {
    const circles = pack([box], { min: 1, max: 10, gap: 0.5 })
    expect(tightest(circles)).toBeGreaterThanOrEqual(0.5 - 1e-9)
    for (const { centre: [x, y], radius } of circles)
      expect(Math.min(x, 100 - x, y, 60 - y) - radius).toBeGreaterThanOrEqual(0.5 - 1e-9)
  })

  it("stays out of holes", () => {
    for (const { points } of pack([box, hole], { min: 1, max: 8 }))
      expect(points.some(([x, y]) => x > 30 && x < 60 && y > 20 && y < 45)).toBe(false)
  })

  it("covers most of the shape", () => {
    const area = pack([box], { min: 0.5, max: 10 }).reduce((sum, { radius }) => sum + Math.PI * radius ** 2, 0)
    expect(area / 6000).toBeGreaterThan(0.75)
  })

  it("packs one size", () => {
    const circles = pack([box], { min: 4, max: 4 })
    expect(circles.length).toBeGreaterThan(40)
    expect(circles.every(({ radius }) => radius === 4)).toBe(true)
  })

  it("gives the same circles for a seed, and others for another", () => {
    const at = (seed) => pack([box], { min: 2, max: 8, seed })
    expect(at(3)).toEqual(at(3))
    expect(at(3)).not.toEqual(at(4))
  })

  it("gives closed lines that Easel can draw", () => {
    const [circle] = pack([box], { min: 5, max: 10 })
    expect(circle.closed).toBe(true)
    for (const [x, y] of circle.points)
      expect(Math.hypot(x - circle.centre[0], y - circle.centre[1])).toBeCloseTo(circle.radius)
    expect(toSVG([{ lines: [circle] }], { width: 100, height: 60 })).toContain("Z")
  })

  it("gives nothing when none fit", () => {
    expect(pack([box], { min: 31, max: 40 })).toEqual([])
    expect(pack([], { min: 1, max: 2 })).toEqual([])
  })

  it("explains what's wrong", () => {
    expect(() => pack([box])).toThrow("min must be a number above 0")
    expect(() => pack([box], { min: 3, max: 2 })).toThrow("max must be at least min, which is 3")
    expect(() => pack([box], { min: 1, max: 2, gap: -1 })).toThrow("gap must be 0 or more")
    expect(() => pack([box], { min: 1, max: 2, size: 3 })).toThrow('options has no "size"')
  })
})
