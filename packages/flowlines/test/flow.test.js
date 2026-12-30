import { describe, expect, test } from "vitest"
import { angles, around, curl, distance, flow, noise, slope } from "../src/index.js"

const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const circle = (cx, cy, r, n = 120) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })
const blob = Array.from({ length: 200 }, (_, i) => {
  const a = (i / 200) * Math.PI * 2
  const r = 25 * (1 + 0.2 * Math.sin(3 * a) + 0.1 * Math.cos(5 * a))
  return [40 + Math.cos(a) * r, 40 + Math.sin(a) * r]
})
const swirls = curl(noise({ seed: 5, scale: 30 }))

const segmentsOf = ({ points, closed }) =>
  points.slice(1).map((p, i) => [points[i], p]).concat(closed ? [[points.at(-1), points[0]]] : [])
const lengthOf = (line) =>
  segmentsOf(line).reduce((sum, [a, b]) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)
const toSegment = (x, y, [[ax, ay], [bx, by]]) => {
  const [ex, ey] = [bx - ax, by - ay]
  const t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)))
  return Math.hypot(x - ax - ex * t, y - ay - ey * t)
}
const nearest = (x, y, segments) => segments.reduce((best, s) => Math.min(best, toSegment(x, y, s)), Infinity)
const inside = (x, y, loop) => {
  let is = false
  loop.forEach(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length]
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) is = !is
  })
  return is
}

describe("spacing", () => {
  test("lays an even field out as parallel lines, exactly the spacing apart", () => {
    const lines = flow(angles(0), { shape: [box(0, 0, 40, 30)], spacing: 2 })
    const heights = lines.map(({ points }) => points[0][1]).sort((a, b) => a - b)
    expect(heights.length).toBe(15)
    heights.slice(1).forEach((y, i) => expect(y - heights[i]).toBeCloseTo(2, 6))
    for (const { points, closed } of lines) {
      expect(closed).toBe(false)
      expect(points.length).toBe(2)
      expect(points[0][0]).toBeCloseTo(0, 9)
      expect(points[1][0]).toBeCloseTo(40, 9)
    }
  })

  test("fills swirling noise without crowding or gaps", () => {
    const lines = flow(swirls, { shape: [blob], spacing: 2 })
    const segments = lines.map(segmentsOf)
    lines.forEach(({ points }, i) => {
      const others = segments.filter((_, j) => j !== i).flat()
      for (const [x, y] of points) expect(nearest(x, y, others)).toBeGreaterThan(0.45 * 2)
    })
    const all = segments.flat()
    for (let x = 12; x < 70; x += 1.7)
      for (let y = 12; y < 70; y += 1.7)
        if (inside(x, y, blob)) expect(nearest(x, y, all)).toBeLessThan(1.4 * 2)
  })

  test("can change across the shape, and leave part of it empty", () => {
    const shape = [box(0, 0, 60, 30)]
    const ink = (lines, from, to) =>
      lines
        .flatMap(segmentsOf)
        .filter(([a, b]) => (a[0] + b[0]) / 2 > from && (a[0] + b[0]) / 2 < to)
        .reduce((sum, [a, b]) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)
    const varied = flow(swirls, { shape, spacing: (x) => (x < 30 ? 1 : 3) })
    const ratio = ink(varied, 3, 27) / ink(varied, 33, 57)
    expect(ratio).toBeGreaterThan(2.2)
    expect(ratio).toBeLessThan(4)
    for (const empty of [Infinity, 0, NaN]) {
      const half = flow(swirls, { shape, spacing: (x) => (x < 30 ? 2 : empty) })
      expect(half.length).toBeGreaterThan(0)
      for (const [x] of half.flatMap(({ points }) => points)) expect(x).toBeLessThan(31)
    }
    expect(flow(swirls, { shape, spacing: () => Infinity })).toEqual([])
  })
})

describe("lines", () => {
  test("follow the field, and end exactly on the edge", () => {
    const lines = flow(swirls, { shape: [blob], spacing: 2 })
    const outline = segmentsOf({ points: blob, closed: true })
    let ends = 0
    for (const line of lines) {
      for (const [a, b] of segmentsOf(line)) {
        const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const [fx, fy] = swirls(mx, my)
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
        const size = Math.hypot(dx, dy) * Math.hypot(fx, fy)
        if (Math.hypot(dx, dy) > 0.1 && Math.hypot(fx, fy) > 0.005)
          expect((dx * fx + dy * fy) / size).toBeGreaterThan(0.95)
      }
      for (const [x, y] of line.points)
        expect(inside(x, y, blob) || nearest(x, y, outline) < 1e-6).toBe(true)
      if (!line.closed)
        for (const [x, y] of [line.points[0], line.points.at(-1)]) if (nearest(x, y, outline) < 1e-6) ends++
    }
    expect(ends).toBeGreaterThan(15)
  })

  test("close into rings when they come back round", () => {
    const rings = flow((x, y) => [30 - y, x - 30], {
      shape: [circle(30, 30, 20)],
      spacing: 2,
      seeds: [[32, 30]],
    })
    const closed = rings.filter((line) => line.closed)
    expect(closed.length).toBeGreaterThanOrEqual(8)
    for (const { points } of closed) {
      const radii = points.map(([x, y]) => Math.hypot(x - 30, y - 30))
      expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(0.1)
      expect(points[0]).not.toEqual(points.at(-1))
    }
  })

  test("stop where the field runs into a point", () => {
    const spokes = flow((x, y) => [30 - x, 30 - y], { shape: [circle(30, 30, 20)], spacing: 2 })
    expect(spokes.length).toBeGreaterThan(5)
    for (const line of spokes) expect(lengthOf(line)).toBeLessThan(20.1)
  })

  test("fill separate parts, and leave holes empty", () => {
    const hole = circle(60, 40, 4)
    const lines = flow(swirls, { shape: [circle(15, 15, 10), circle(60, 40, 10), hole], spacing: 1.5 })
    const segments = lines.flatMap(segmentsOf)
    expect(nearest(15, 15, segments)).toBeLessThan(2)
    expect(nearest(60, 33, segments)).toBeLessThan(2)
    for (const [a, b] of segments)
      expect(inside((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, circle(60, 40, 3.9))).toBe(false)
  })

  test("part round a rock instead of running into it", () => {
    const rock = circle(60, 40, 12)
    const options = { shape: [box(10, 10, 100, 60), rock], spacing: 2 }
    const level = (x, y) => y
    const endsOnRock = (lines) =>
      lines
        .filter((line) => !line.closed)
        .flatMap(({ points }) => [points[0], points.at(-1)])
        .filter(([x, y]) => Math.hypot(x - 60, y - 40) < 12.05).length
    expect(endsOnRock(flow(curl(level), options))).toBeGreaterThan(15)
    expect(endsOnRock(flow(curl(around(level, [rock], { reach: 8 })), options))).toBeLessThanOrEqual(4)
  })
})

describe("normals", () => {
  test("stand straight out from a shape's edge, and leave it alone", () => {
    const edge = distance([circle(40, 40, 12)])
    const fur = flow(slope(edge), {
      shape: [box(0, 0, 80, 80), circle(40, 40, 12)],
      spacing: (x, y) => (edge(x, y) < 10 ? 2 : Infinity),
    })
    expect(fur.length).toBeGreaterThan(30)
    for (const { points } of fur) {
      const [[ax, ay], [bx, by]] = [points[0], points.at(-1)]
      const [out, across] = [(ax - 40) * (bx - ax) + (ay - 40) * (by - ay), (ax - 40) * (by - ay) - (ay - 40) * (bx - ax)]
      expect(Math.abs(Math.atan2(across, out))).toBeLessThan(0.05)
      expect(edge(bx, by)).toBeLessThan(11)
    }
  })
})

describe("options", () => {
  const shape = [box(0, 0, 40, 40)]

  test("maxLength breaks lines into dashes", () => {
    const dashes = flow(angles(0), { shape, spacing: 2, maxLength: 8 })
    for (const dash of dashes) expect(lengthOf(dash)).toBeLessThanOrEqual(8 + 1e-9)
    const y = dashes[0].points[0][1]
    const row = dashes
      .filter(({ points }) => Math.abs(points[0][1] - y) < 1e-6)
      .sort((a, b) => a.points[0][0] - b.points[0][0])
    expect(row.length).toBeGreaterThanOrEqual(4)
    row.slice(1).forEach(({ points }, i) => {
      const gap = points[0][0] - row[i].points[1][0]
      expect(gap).toBeGreaterThan(1 - 1e-6)
      expect(gap).toBeLessThan(2 + 1e-6)
    })
  })

  test("minLength drops short lines, and is the spacing by default", () => {
    const shortest = (lines) => Math.min(...lines.map(lengthOf))
    expect(shortest(flow(swirls, { shape: [blob], spacing: 2 }))).toBeGreaterThan(1.95)
    expect(shortest(flow(swirls, { shape: [blob], spacing: 2, minLength: 10 }))).toBeGreaterThan(9.9)
  })

  test("closest sets how near lines may get", () => {
    const count = (closest) => flow(swirls, { shape: [blob], spacing: 2, closest }).length
    expect(count(0.9)).toBeGreaterThan(count(0.3))
  })

  test("seeds choose where lines start", () => {
    const lines = flow(angles(0), { shape, spacing: 3, seeds: [[20, 7]] })
    expect(lines.some(({ points }) => Math.abs(points[0][1] - 7) < 1e-9)).toBe(true)
  })

  test("stopAt ends lines wherever it's true", () => {
    const lines = flow(angles(0), { shape, spacing: 2, stopAt: (x, y) => Math.hypot(x - 20, y - 20) < 8 })
    const gaps = lines.flatMap(({ points }) => points).map(([x, y]) => Math.hypot(x - 20, y - 20))
    expect(Math.min(...gaps)).toBeGreaterThan(8 - 0.01)
    expect(Math.min(...gaps)).toBeLessThan(8.1)
  })

  test("the same input gives the same lines, and an empty shape gives none", () => {
    const options = { shape: [blob], spacing: 2 }
    expect(flow(swirls, options)).toEqual(flow(swirls, options))
    expect(flow(swirls, { shape: [], spacing: 2 })).toEqual([])
  })

  test("mistakes are explained", () => {
    expect(() => flow(3, { shape, spacing: 2 })).toThrow("field must be a function")
    expect(() => flow(noise({ scale: 9 }), { shape, spacing: 2 })).toThrow("angles(), curl() or slope()")
    expect(() => flow(swirls, { shape: shape[0], spacing: 2 })).toThrow("shape must be a list of loops")
    expect(() => flow(swirls, { shape })).toThrow("spacing")
    expect(() => flow(swirls, { shape, spacing: 0 })).toThrow(RangeError)
    expect(() => flow(swirls, { shape, spacing: 2, closest: 2 })).toThrow("closest")
    expect(() => flow(swirls, { shape, spacing: 2, space: 3 })).toThrow('"space"')
    expect(() => flow(swirls, { shape, spacing: 2, seeds: [[1]] })).toThrow("seeds[0]")
  })
})
