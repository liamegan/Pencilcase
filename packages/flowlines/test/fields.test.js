import { describe, expect, test } from "vitest"
import { angles, around, curl, distance, noise, slope } from "../src/index.js"

const circle = (cx, cy, r, n = 100) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })
/** A surface whose curl flows evenly at an angle. */
const tilt = (angle) => (x, y) => y * Math.cos(angle) - x * Math.sin(angle)

/** The middle of each edge of a loop, with the way out of it. */
const edgesOf = (loop) =>
  loop.map(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length]
    const length = Math.hypot(bx - ax, by - ay)
    return { x: (ax + bx) / 2, y: (ay + by) / 2, nx: (by - ay) / length, ny: (ax - bx) / length }
  })

describe("noise", () => {
  test("is the same for the same seed, and stays in range", () => {
    const [a, b, c] = [1, 1, 2].map((seed) => noise({ seed, scale: 20, octaves: 3 }))
    let [low, high, differs] = [0, 0, false]
    for (let i = 0; i < 4000; i++) {
      const [x, y] = [(i % 63) * 3.1, i * 0.17]
      const value = a(x, y)
      expect(b(x, y)).toBe(value)
      differs ||= c(x, y) !== value
      low = Math.min(low, value)
      high = Math.max(high, value)
    }
    expect(differs).toBe(true)
    expect(low).toBeGreaterThan(-1.01)
    expect(high).toBeLessThan(1.01)
    expect(high - low).toBeGreaterThan(0.8)
  })

  test("explains a bad option", () => {
    expect(() => noise()).toThrow("scale")
    expect(() => noise({ scale: 0 })).toThrow(RangeError)
    expect(() => noise({ scale: 5, octaves: 1.5 })).toThrow("octaves")
    expect(() => noise({ scale: 5, sede: 2 })).toThrow('"sede"')
  })
})

describe("angles and curl", () => {
  test("turn clockwise on screen from the right", () => {
    expect(angles(Math.PI / 2)(3, 4)[1]).toBeCloseTo(1, 12)
    expect(angles((x) => x)(0.5, 0)).toEqual([Math.cos(0.5), Math.sin(0.5)])
    for (const angle of [0, 0.4, -1.2, 2.5]) {
      const [dx, dy] = curl(tilt(angle))(10, 20)
      expect(dx).toBeCloseTo(Math.cos(angle), 9)
      expect(dy).toBeCloseTo(Math.sin(angle), 9)
    }
  })

  test("curl runs along the surface's contours", () => {
    const field = curl((x, y) => Math.sin(x) * Math.cos(y / 2))
    const [dx, dy] = field(0.3, 1.2)
    expect(dx).toBeCloseTo(-0.5 * Math.sin(0.3) * Math.sin(0.6), 4)
    expect(dy).toBeCloseTo(-Math.cos(0.3) * Math.cos(0.6), 4)
  })

  test("explain what they need", () => {
    expect(() => curl(3)).toThrow("surface must be a function")
    expect(() => angles("up")).toThrow("angle must be a function")
    expect(() => curl(tilt(0), { step: 0 })).toThrow(RangeError)
  })
})

describe("slope and distance", () => {
  test("slope runs uphill, at right angles to curl", () => {
    const surface = (x, y) => Math.sin(x) * Math.cos(y / 2)
    const [dx, dy] = slope(surface)(0.3, 1.2)
    expect(dx).toBeCloseTo(Math.cos(0.3) * Math.cos(0.6), 4)
    expect(dy).toBeCloseTo(-0.5 * Math.sin(0.3) * Math.sin(0.6), 4)
    const [cx, cy] = curl(surface)(0.3, 1.2)
    expect(cx * dx + cy * dy).toBeCloseTo(0, 12)
  })

  test("distance is exact everywhere, and negative inside", () => {
    const shape = [circle(50, 50, 20, 41), circle(55, 48, 6, 7), circle(90, 90, 5, 300)]
    const surface = distance(shape)
    const edges = shape.flatMap((loop) => loop.map((a, i) => [a, loop[(i + 1) % loop.length]]))
    let state = 7
    const random = () => (state = (state * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 1500; i++) {
      const spread = i % 5 ? 120 : 5000
      const [x, y] = [60 + (random() - 0.5) * spread, 60 + (random() - 0.5) * spread]
      let nearest = Infinity
      let inside = false
      for (const [[ax, ay], [bx, by]] of edges) {
        const [ex, ey] = [bx - ax, by - ay]
        const t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)))
        nearest = Math.min(nearest, Math.hypot(x - ax - ex * t, y - ay - ey * t))
        if (ay > y !== by > y && x < ax + ((y - ay) / ey) * ex) inside = !inside
      }
      expect(surface(x, y)).toBeCloseTo(inside ? -nearest : nearest, 8)
    }
  })

  test("together they point straight out, on both sides of the edge", () => {
    const normals = slope(distance([[[0, 0], [40, 0], [40, 40], [0, 40]]]))
    for (const x of [-5, -0.001, 0.001, 5]) {
      const [dx, dy] = normals(x, 20)
      expect(dx).toBeCloseTo(-1, 6)
      expect(dy).toBeCloseTo(0, 6)
    }
  })

  test("an empty shape is infinitely far away", () => {
    expect(distance([])(3, 4)).toBe(Infinity)
    expect(() => distance(circle(5, 5, 5))).toThrow("Put a single one in a list")
  })
})

describe("around", () => {
  test("runs the flow along each edge, and not through it", () => {
    const rocks = [circle(60, 60, 15), circle(120, 70, 10, 7)]
    for (const angle of [0, 0.7]) {
      const field = curl(around(tilt(angle), rocks, { reach: 8 }))
      for (const rock of rocks) {
        let along = 0
        for (const { x, y, nx, ny } of edgesOf(rock)) {
          const [dx, dy] = field(x, y)
          expect(Math.abs(dx * nx + dy * ny)).toBeLessThan(0.03)
          along = Math.max(along, Math.abs(dx * ny - dy * nx))
        }
        expect(along).toBeGreaterThan(1)
      }
    }
  })

  test("parts the flow in two, even when it curves", () => {
    const rock = circle(80, 60, 14)
    const hills = noise({ seed: 3, scale: 50 })
    const field = curl(around((x, y) => 40 * hills(x, y), [rock], { reach: 8 }))
    const along = edgesOf(rock).map(({ x, y, nx, ny }) => {
      const [dx, dy] = field(x, y)
      return Math.sign(dx * ny - dy * nx)
    })
    const changes = along.filter((sign, i) => sign !== along[(i + 1) % along.length]).length
    expect(changes).toBeGreaterThanOrEqual(2)
    expect(changes % 2).toBe(0)
  })

  test("leaves the surface alone beyond its reach", () => {
    const open = tilt(0.3)
    const bent = around(open, [circle(50, 50, 12)], { reach: 6 })
    let changed = 0
    for (let x = 0.5; x < 100; x += 2.3)
      for (let y = 0.5; y < 100; y += 2.3) {
        const distance = Math.hypot(x - 50, y - 50) - 12
        if (distance > 6.05) expect(bent(x, y)).toBe(open(x, y))
        else if (distance > 0 && distance < 5 && bent(x, y) !== open(x, y)) changed++
      }
    expect(changed).toBeGreaterThan(50)
  })

  test("lets flow through a gap, and joins obstacles that overlap", () => {
    const open = tilt(0)
    const heights = (surface, loop) => edgesOf(loop).map(({ x, y }) => surface(x, y))
    const spread = (values) => Math.max(...values) - Math.min(...values)

    const [a, b] = [circle(50, 40, 12), circle(50, 66, 12)]
    const gap = around(open, [a, b], { reach: 8 })
    expect(spread(heights(gap, a))).toBeLessThan(0.05)
    expect(spread(heights(gap, b))).toBeLessThan(0.05)
    expect(curl(gap)(50, 53)[0]).toBeGreaterThan(1)

    const [c, d] = [circle(50, 45, 12), circle(50, 60, 12)]
    const joined = around(open, [c, d], { reach: 8 })
    expect(joined(50, 33)).toBeCloseTo(joined(50, 72), 1)
  })

  test("changes smoothly everywhere, even inside an obstacle between two others", () => {
    const slab = (x, width) => [[x, 90], [x + width, 90], [x + width, 120], [x, 120]]
    const surface = around(tilt(Math.PI / 2), [slab(90, 9), slab(100, 2), slab(103, 9)], { reach: 20 })
    let last = surface(85, 105)
    for (let x = 85; x < 118; x += 0.005) {
      const value = surface(x, 105)
      expect(Math.abs(value - last)).toBeLessThan(0.3)
      last = value
    }
  })

  test("takes loops, shapes with holes, and nothing at all", () => {
    const open = tilt(0)
    expect(around(open, [], { reach: 5 })).toBe(open)
    const loop = circle(50, 50, 20)
    const forms = [loop, { points: loop, closed: true }, [loop], [loop, circle(50, 50, 5)]]
    // An obstacle's hole is part of its edge, but it's centred here, so the average is the same.
    for (const form of forms) expect(around(open, [form], { reach: 5 })(50, 30)).toBeCloseTo(50, 1)
  })

  test("explains what it needs", () => {
    const loop = circle(50, 50, 20)
    expect(() => around(tilt(0), loop, { reach: 5 })).toThrow("Put a single one in a list")
    expect(() => around(tilt(0), [loop])).toThrow("reach")
    expect(() => around(tilt(0), [{ points: loop }], { reach: 5 })).toThrow("obstacles[0][0] is an open line")
  })
})
