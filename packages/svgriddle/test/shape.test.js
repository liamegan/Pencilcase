import { describe, expect, test } from "vitest"
import { combine, concentric, hexagonal, polar, square, triangular } from "../src/index.js"
import { lengthOf, shoelace, sum } from "./helpers.js"

const page = { width: 100, height: 100 }
const grid = combine([square({ rotation: 0.12 }), polar({ x: 40, spokes: 9 }), concentric({ x: 70 })], page)

/** How far a point is from the lines of some loops. */
const gapTo = (loops, [x, y]) =>
  Math.min(
    ...loops.flatMap((loop) =>
      loop.map(([ax, ay], i) => {
        const [bx, by] = loop[(i + 1) % loop.length]
        const [dx, dy] = [bx - ax, by - ay]
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
        return Math.hypot(ax + dx * t - x, ay + dy * t - y)
      })
    )
  )

describe("merge", () => {
  test("joins every cell back into the page", () => {
    for (const grids of [[square()], [hexagonal(), polar()], [triangular({ rotation: 0.3 }), concentric()]]) {
      const all = combine(grids, page)
      const shape = all.merge(all.cells)
      expect(shape.area).toBeCloseTo(10000, 4)
      expect(shape.bounds).toEqual({ x0: expect.closeTo(0), y0: expect.closeTo(0), x1: expect.closeTo(100), y1: expect.closeTo(100) })
      expect(shape.polygons()).toHaveLength(1)
      expect(lengthOf(shape.path())).toBeCloseTo(400, 1)
    }
  })

  test("covers just the cells it's given", () => {
    for (const every of [2, 3, 5]) {
      const cells = grid.cells.filter(({ id }) => id % every)
      const shape = grid.merge(cells)
      expect(shape.area).toBeCloseTo(sum(cells.map(({ area }) => area)), 6)
      expect(sum(shape.polygons(0.0001).map(shoelace))).toBeCloseTo(shape.area, 0)
      for (const cell of grid.cells) expect(shape.contains(...cell.point)).toBe(cells.includes(cell))
      expect(shape.contains(...shape.point)).toBe(true)
    }
  })

  test("draws only edges between a chosen cell and another", () => {
    const [cell] = grid.cells
    const [other] = cell.neighbours()
    const both = lengthOf(cell.path()) + lengthOf(other.path())
    const shape = grid.merge([cell, other])
    expect(shape.polygons()).toHaveLength(1)
    expect(lengthOf(shape.path())).toBeLessThan(both - 0.5)
  })

  test("leaves a hole where a cell is left out", () => {
    const squares = combine([square({ cellWidth: 10, cellHeight: 10 })], page)
    const middle = squares.cellAt(45, 45)
    const shape = squares.merge(squares.cells.filter((cell) => cell !== middle))
    expect(shape.polygons().map((loop) => Math.sign(shoelace(loop)))).toEqual([1, -1])
    expect(shape.contains(45, 45)).toBe(false)
  })

  test("keeps parts that don't touch, or only meet at a corner, apart", () => {
    const squares = combine([square({ cellWidth: 10, cellHeight: 10, x: 50, y: 50 })], page)
    const at = (...spots) => squares.merge(spots.map(([x, y]) => squares.cellAt(x, y)))
    const apart = at([5, 5], [95, 95])
    expect(apart.polygons()).toHaveLength(2)
    expect(apart.contains(...apart.point)).toBe(true)
    expect(at([5, 5], [15, 15]).polygons()).toHaveLength(2)
    expect(at([5, 5], [5, 5]).area).toBeCloseTo(100)
  })

  test("a cell inside another fills its hole", () => {
    const circle = combine([concentric({ rings: 1, spacing: 20 })], page)
    const [outer, inner] = [circle.cellAt(1, 1), circle.cellAt(50, 50)]
    expect(circle.merge([outer, inner]).polygons()).toHaveLength(1)
    expect(circle.merge([outer]).polygons()).toHaveLength(2)
  })

  test("explains what's wrong", () => {
    expect(() => grid.merge([])).toThrow(RangeError)
    expect(() => grid.merge([combine([], page).cells[0]])).toThrow(/this grid's own cells/)
  })
})

describe("inscribedCircle", () => {
  test("fits a square, a circle and a rectangle's middle", () => {
    const squares = combine([square({ cellWidth: 20, cellHeight: 20, x: 50, y: 50 })], page)
    const inSquare = squares.cellAt(55, 55).inscribedCircle()
    expect(inSquare.radius).toBeCloseTo(10, 6)
    const ring = combine([concentric({ rings: 1, spacing: 20 })], page)
    const inCircle = ring.cellAt(50, 50).inscribedCircle()
    expect(inCircle).toEqual({ centre: [expect.closeTo(50), expect.closeTo(50)], radius: expect.closeTo(20) })
    const row = squares.merge([squares.cellAt(5, 45), squares.cellAt(15, 45), squares.cellAt(35, 45)])
    const { centre, radius } = row.inscribedCircle()
    expect(centre[1]).toBeCloseTo((row.bounds.y0 + row.bounds.y1) / 2)
    expect(centre[0]).toBeCloseTo((row.bounds.x0 + row.bounds.x1) / 2)
    expect(radius).toBeCloseTo(10, 6)
  })

  test("fills the width of a thin ring", () => {
    const rings = combine([concentric({ rings: 5, spacing: 8 })], page)
    expect(rings.cellAt(50 + 36, 50).inscribedCircle().radius).toBeCloseTo(4, 2)
  })

  test("never crosses an edge, and leaves no room for a larger one", () => {
    const shapes = [...grid.cells, grid.merge(grid.cells.filter(({ id }) => id % 4))]
    for (const shape of shapes) {
      const { centre, radius } = shape.inscribedCircle()
      const loops = shape.polygons(0.0005)
      expect(shape.contains(...centre)).toBe(true)
      expect(radius).toBeGreaterThan(0)
      expect(gapTo(loops, centre)).toBeCloseTo(radius, 2)
      const { x0, y0, x1, y1 } = shape.bounds
      const longest = Math.max(x1 - x0, y1 - y0)
      for (let i = 0; i < 100; i++) {
        const spot = [x0 + ((i % 10) + 0.5) * ((x1 - x0) / 10), y0 + (Math.floor(i / 10) + 0.5) * ((y1 - y0) / 10)]
        if (shape.contains(...spot)) expect(gapTo(loops, spot)).toBeLessThan(radius + longest * 0.001 + 0.001)
      }
    }
  })
})
