import { combine, square } from "svgriddle"
import { describe, expect, it } from "vitest"
import { scatter } from "@liamegan1/scatter"

const box = [[0, 0], [100, 0], [100, 60], [0, 60]]
const small = (x, y, size) => [[x, y], [x + size, y], [x + size, y + size], [x, y + size]]

const closest = (points) => {
  let least = Infinity
  points.forEach(([ax, ay], i) => {
    for (const [bx, by] of points.slice(i + 1)) least = Math.min(least, Math.hypot(ax - bx, ay - by))
  })
  return least
}

describe("scatter", () => {
  it("keeps points apart, and inside the shape", () => {
    const points = scatter([box], { spacing: 4 })
    expect(closest(points)).toBeGreaterThanOrEqual(4)
    expect(points.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 60)).toBe(true)
  })

  it("leaves hardly any room for another", () => {
    const points = scatter([box], { spacing: 4 })
    let empty = 0
    for (let x = 0.5; x < 100; x++)
      for (let y = 0.5; y < 60; y++)
        if (points.every(([px, py]) => Math.hypot(px - x, py - y) >= 4)) empty++
    expect(empty / 6000).toBeLessThan(0.01)
  })

  it("gives the same points for a seed, and others for another", () => {
    const at = (seed) => scatter([box], { spacing: 5, seed })
    expect(at(3)).toEqual(at(3))
    expect(at(3)).not.toEqual(at(4))
    expect(at(1)).toEqual(scatter([box], { spacing: 5 }))
  })

  it("leaves holes empty and reaches separate parts", () => {
    const points = scatter([box, small(20, 10, 40), small(200, 0, 20)], { spacing: 3 })
    expect(points.some(([x, y]) => x > 20 && x < 60 && y > 10 && y < 50)).toBe(false)
    expect(points.filter(([x]) => x >= 200).length).toBeGreaterThan(20)
  })

  it("keeps points apart by the average of a varying spacing", () => {
    const spacing = (x) => 1 + x / 10
    const points = scatter([box], { spacing })
    points.forEach(([ax, ay], i) => {
      for (const [bx, by] of points.slice(i + 1))
        expect(Math.hypot(ax - bx, ay - by)).toBeGreaterThanOrEqual((spacing(ax) + spacing(bx)) / 2 - 1e-9)
    })
    const left = points.filter(([x]) => x < 50).length
    expect(left).toBeGreaterThan((points.length - left) * 4)
  })

  it("leaves places without a spacing empty", () => {
    const points = scatter([box], { spacing: (x) => (x < 50 ? 4 : x < 75 ? Infinity : 0) })
    expect(points.length).toBeGreaterThan(50)
    expect(points.every(([x]) => x < 50)).toBe(true)
    expect(scatter([box], { spacing: () => NaN })).toEqual([])
  })

  it("fills SVGriddle's cells", () => {
    const grid = combine([square({ cellWidth: 30, cellHeight: 30 })], { width: 100, height: 60 })
    for (const cell of grid.cells) {
      const points = scatter(cell.polygons(), { spacing: 4 })
      expect(points.every(([x, y]) => grid.cellAt(x, y))).toBe(true)
      expect(points.length).toBeGreaterThan(0)
    }
  })

  it("gives nothing for an empty shape", () => {
    expect(scatter([], { spacing: 4 })).toEqual([])
  })

  it("explains what's wrong", () => {
    expect(() => scatter(box, { spacing: 4 })).toThrow("list of loops")
    expect(() => scatter([box])).toThrow("spacing must be a number")
    expect(() => scatter([box], { spacing: 0 })).toThrow("spacing must be a number above 0")
    expect(() => scatter([box], { spacing: 4, seed: 1.5 })).toThrow("seed must be a whole number")
    expect(() => scatter([box], { spacing: 4, sed: 1 })).toThrow('options has no "sed"')
  })
})
