import { describe, expect, test } from "vitest"
import { combine, concentric, hexagonal, polar, square } from "../src/index.js"
import { lengthOf, shoelace, sum } from "./helpers.js"

const page = { width: 100, height: 100 }
const squares = square({ cellWidth: 20, cellHeight: 20, x: 50, y: 50 })
const spokes = polar({ x: 40, spokes: 9 })
const mixed = combine([square({ rotation: 0.12 }), spokes, concentric({ x: 70 }), hexagonal({ side: 21 })], page)
const plain = combine([squares], page)

const at = (grid, x, y) => grid.vertices.find((v) => Math.hypot(v.x - x, v.y - y) < 1e-6)
const gap = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by)

/** Repeatable, and spread evenly over the page. */
const spots = Array.from({ length: 150 }, (_, i) => [(i * 61.8034) % 100, (i * 38.1966 * 1.7) % 100])

describe("vertices", () => {
  test("know their cells and neighbours, clockwise on screen", () => {
    const vertex = at(plain, 50, 50)
    expect(vertex.cells()).toHaveLength(4)
    const angles = vertex.neighbours().map(({ x, y }) => Math.round((Math.atan2(y - 50, x - 50) * 2) / Math.PI))
    expect(vertex.neighbours().every((other) => Math.abs(gap([other.x, other.y], [50, 50]) - 20) < 1e-9)).toBe(true)
    const turns = angles.map((a, i) => (angles[(i + 1) % 4] - a + 8) % 4)
    expect(turns).toEqual([1, 1, 1, 1])
    expect(at(plain, 0, 0).cells()).toHaveLength(1)
  })

  test("agree with cells and edges", () => {
    for (const vertex of mixed.vertices) {
      for (const cell of vertex.cells()) expect(cell.vertices()).toContain(vertex)
      for (const other of vertex.neighbours()) expect(other.neighbours()).toContain(vertex)
    }
    for (const cell of mixed.cells) for (const vertex of cell.vertices()) expect(vertex.cells()).toContain(cell)
    const joined = sum(mixed.vertices.map((vertex) => vertex.neighbours().length))
    const pairs = new Set(
      mixed.edges.map(({ ends }) => ends.map((v) => mixed.vertices.indexOf(v)).sort((a, b) => a - b).join())
    )
    expect(joined).toBe(pairs.size * 2)
  })

  test("a cell's go round it in order", () => {
    const corners = plain.cellAt(55, 55).vertices().map(({ x, y }) => [x, y])
    expect(corners).toHaveLength(4)
    expect(shoelace(corners)).toBeCloseTo(400)
  })
})

describe("centroid", () => {
  test("matches the points' own balance point", () => {
    const shapes = [...mixed.cells, mixed.merge(mixed.cells.filter(({ id }) => id % 3))]
    const lone = combine([concentric({ rings: 1, spacing: 12, x: 30 })], page)
    for (const shape of [...shapes, ...lone.cells]) {
      let [mx, my, area] = [0, 0, 0]
      for (const loop of shape.polygons(0.00001))
        loop.forEach(([ax, ay], i) => {
          const [bx, by] = loop[(i + 1) % loop.length]
          const cross = (ax * by - bx * ay) / 2
          mx += ((ax + bx) / 3) * cross
          my += ((ay + by) / 3) * cross
          area += cross
        })
      if (area < 0.01) continue
      expect(gap(shape.centroid, [mx / area, my / area])).toBeLessThan(0.01)
    }
  })
})

describe("edges", () => {
  test("cover every line once", () => {
    const total = sum(mixed.strokes().map(lengthOf))
    expect(sum(mixed.edges.map(({ length }) => length))).toBeCloseTo(total, 0)
    const twice = combine([squares, { ...squares }], page)
    expect(twice.edges).toHaveLength(plain.edges.length)
    expect(new Set(twice.edges.map(({ grid }) => grid))).toEqual(new Set([null, squares]))
  })

  test("know their cells, grid, middle and points", () => {
    for (const edge of mixed.edges) {
      const cells = edge.cells()
      expect(cells.length).toBeGreaterThan(0)
      if (edge.grid === null) expect(cells).toHaveLength(1)
      if (cells.length === 2) expect(cells[0].neighbours()).toContain(cells[1])
      const { points, closed } = edge.line()
      expect(closed).toBe(false)
      expect(gap(points[0], [edge.ends[0].x, edge.ends[0].y])).toBeLessThan(0.001)
      const nearest = Math.min(...edge.line(0.0001).points.map((point) => gap(point, edge.midpoint)))
      expect(nearest).toBeLessThanOrEqual(edge.length / 2 + 0.001)
      expect(lengthOf(edge.path())).toBeCloseTo(edge.length, 1)
    }
    expect(mixed.edges.some(({ grid }) => grid === spokes)).toBe(true)
  })

  test("a circle is one edge, even when it touches something", () => {
    const lone = combine([concentric({ rings: 1, spacing: 20 })], page)
    const [circle] = lone.edges.filter(({ grid }) => grid)
    expect(lone.edges).toHaveLength(5)
    expect(circle).toMatchObject({ ends: [], length: expect.closeTo(Math.PI * 40) })
    expect(circle.line().closed).toBe(true)
    expect(circle.cells()).toHaveLength(2)

    const pair = combine([concentric({ rings: 1, spacing: 20, x: 30 }), concentric({ rings: 1, spacing: 20, x: 70 })], page)
    const touching = pair.edges.filter(({ grid }) => grid)
    expect(touching).toHaveLength(2)
    for (const { ends } of touching) expect(ends).toEqual([at(pair, 50, 50), at(pair, 50, 50)])
    expect(at(pair, 50, 50).neighbours()).toEqual([])
    expect(at(pair, 50, 50).cells()).toHaveLength(3)
  })
})

describe("strokes", () => {
  test("can leave out the frame, or take edges", () => {
    const inner = plain.strokes(undefined, { frame: false })
    expect(sum(inner.map(lengthOf))).toBeCloseTo(sum(plain.strokes().map(lengthOf)) - 400)
    const lines = plain.strokeLines(plain.cells, 0.1, { frame: false })
    expect(lines).toHaveLength(inner.length)
    const own = mixed.edges.filter(({ grid }) => grid === spokes)
    expect(sum(mixed.strokes(own).map(lengthOf))).toBeCloseTo(sum(own.map(({ length }) => length)), 0)
    expect(mixed.strokes(own).length).toBeLessThan(own.length)
    expect(mixed.strokes([])).toEqual([])
  })

  test("only take what belongs to the grid", () => {
    expect(() => mixed.strokes(plain.edges)).toThrow(/own edges/)
    expect(() => mixed.strokes(plain.cells)).toThrow(/own cells/)
    expect(() => mixed.strokes(undefined, { border: false })).toThrow(/no "border"/)
  })
})

describe("snap", () => {
  test("prefers anything to an edge", () => {
    const options = { maxDistance: 3 }
    expect(plain.snap(51, 52, options)).toMatchObject({ type: "vertex", target: at(plain, 50, 50), point: [expect.closeTo(50), expect.closeTo(50)] })
    expect(plain.snap(61, 51, options)).toMatchObject({ type: "midpoint", point: [expect.closeTo(60), expect.closeTo(50)] })
    expect(plain.snap(61, 61, options)).toMatchObject({ type: "centre", target: plain.cellAt(61, 61), distance: expect.closeTo(Math.SQRT2) })
    expect(plain.snap(55, 51, options)).toMatchObject({ type: "edge", point: [expect.closeTo(55), expect.closeTo(50)], distance: expect.closeTo(1) })
    expect(plain.snap(55, 55, options)).toBeNull()
    expect(plain.snap(51, 52, { maxDistance: 3, to: ["edge"] })).toMatchObject({ type: "edge", distance: expect.closeTo(1) })
  })

  test("finds the closest place on any edge", () => {
    for (const spot of spots) {
      const found = mixed.snap(...spot, { maxDistance: 100, to: ["edge"] })
      const nearest = Math.min(...mixed.edges.flatMap((edge) => edge.line(0.0005).points.map((p) => gap(p, spot))))
      expect(found.distance).toBeLessThan(nearest + 0.001)
      expect(gap(found.point, spot)).toBeCloseTo(found.distance)
      expect(mixed.snap(...found.point, { maxDistance: 0.001, to: ["edge"] })).not.toBeNull()
    }
  })

  test("explains what's wrong", () => {
    expect(() => plain.snap(1, 1)).toThrow(/maxDistance must be/)
    expect(() => plain.snap(1, 1, { maxDistance: 1, to: ["corner"] })).toThrow(/to can have "vertex"/)
  })
})

describe("finding cells", () => {
  test("cellsIn finds cells partly or wholly in a rectangle", () => {
    const area = { x0: 12, y0: 12, x1: 48, y1: 33 }
    expect(plain.cellsIn(area)).toHaveLength(4)
    expect(plain.cellsIn({ x0: 48, y0: 33, x1: 12, y1: 12 })).toEqual(plain.cellsIn(area))
    // Sharing an edge isn't being in it.
    expect(plain.cellsIn({ x0: 10, y0: 10, x1: 30, y1: 30 })).toEqual([plain.cellAt(20, 20)])
    expect(plain.cellsIn({ x0: 9, y0: 9, x1: 52, y1: 32 }, { whole: true })).toHaveLength(2)
    expect(plain.cellsIn({ x0: 20, y0: 20, x1: 20, y1: 20 })).toEqual([plain.cellAt(20, 20)])
    expect(plain.cellsIn({ x0: 200, y0: 20, x1: 300, y1: 40 })).toEqual([])
    expect(() => plain.cellsIn({ x0: 1 })).toThrow(/y0 must be/)
  })

  test("cellsIn matches a plain check", () => {
    for (let i = 0; i < 40; i++) {
      const [[x0, y0], [x1, y1]] = [spots[i], spots[i + 50]]
      const found = new Set(mixed.cellsIn({ x0, y0, x1, y1 }))
      const seen = new Set()
      for (let a = 0.5; a < 40; a++)
        for (let b = 0.5; b < 40; b++) seen.add(mixed.cellAt(x0 + ((x1 - x0) * a) / 40, y0 + ((y1 - y0) * b) / 40))
      seen.delete(null)
      for (const cell of seen) expect(found).toContain(cell)
      // Samples miss small cells, so look for each of those along its own edges.
      const [left, right] = [Math.min(x0, x1), Math.max(x0, x1)]
      const [top, bottom] = [Math.min(y0, y1), Math.max(y0, y1)]
      for (const cell of found) {
        if (seen.has(cell)) continue
        const isIn = cell.polygons(0.001).some((loop) =>
          loop.some(([ax, ay], k) => {
            const [bx, by] = loop[(k + 1) % loop.length]
            const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.02)
            return Array.from({ length: steps }, (_, n) => [ax + ((bx - ax) * n) / steps, ay + ((by - ay) * n) / steps]).some(
              ([x, y]) => x > left - 0.03 && x < right + 0.03 && y > top - 0.03 && y < bottom + 0.03
            )
          })
        )
        expect(isIn).toBe(true)
      }
    }
  })

  test("cellsAlong follows a line in order", () => {
    const along = plain.cellsAlong([[5, 20], [95, 20]])
    expect(along).toEqual([5, 20, 40, 60, 80, 95].map((x) => plain.cellAt(x, 20)))
    // Straight through a corner, it skips the cells on either side.
    expect(plain.cellsAlong([[40, 40], [60, 60]])).toEqual([plain.cellAt(40, 40), plain.cellAt(60, 60)])
    expect(plain.cellsAlong([[40, 40]])).toEqual([plain.cellAt(40, 40)])
    expect(plain.cellsAlong([[-20, 20], [-5, 20]])).toEqual([])
    expect(plain.cellsAlong([])).toEqual([])
  })

  test("cellsAlong matches a plain check", () => {
    for (let i = 0; i < 60; i++) {
      const [a, b] = [spots[i], spots[i + 60]]
      const found = mixed.cellsAlong([a, b])
      const seen = new Set()
      for (let k = 0; k <= 2000; k++) seen.add(mixed.cellAt(a[0] + ((b[0] - a[0]) * k) / 2000, a[1] + ((b[1] - a[1]) * k) / 2000))
      seen.delete(null)
      expect(found.filter((cell) => seen.has(cell))).toEqual([...seen])
      expect(found.length - seen.size).toBeLessThan(3)
    }
  })
})
