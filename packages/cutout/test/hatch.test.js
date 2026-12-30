import { describe, expect, test } from "vitest"
import { hatch } from "../src/index.js"
import { blob, circle, distanceToEdge, inkLength, isInside, makeRandom, open, rect, ring, samples, tidy } from "./helpers.js"

const box = [rect(0, 0, 10, 10)]
const heights = (lines) => lines.map(({ points }) => points[0][1])

describe("lines", () => {
  test("are evenly spaced, and off edges on whole numbers", () => {
    const lines = hatch(box, { spacing: 1 })
    expect(lines).toHaveLength(10)
    heights(lines).forEach((y, i) => expect(y).toBeCloseTo(i + 0.5))
    // With no offset they start on the top edge, and finish on the bottom one.
    expect(hatch(box, { spacing: 1, offset: 0 })).toHaveLength(11)
  })

  test("run back and forth", () => {
    expect(tidy(hatch(box, { spacing: 5 }))).toEqual([
      open([0, 2.5], [10, 2.5]), open([10, 7.5], [0, 7.5]),
    ])
  })

  test("turn clockwise, in radians", () => {
    for (const { points: [a, b] } of hatch(box, { spacing: 1, angle: Math.PI / 2 }))
      expect(a[0]).toBeCloseTo(b[0])
    const [{ points: [a, b] }] = hatch(box, { spacing: 1, angle: 0.2 }).slice(4)
    expect((b[1] - a[1]) / (b[0] - a[0])).toBeCloseTo(Math.tan(0.2))
  })

  test("stay inside any shape, and end on its edge", () => {
    const random = makeRandom(5)
    for (let i = 0; i < 40; i++) {
      const shape = i % 2 ? [blob(random, 30, 30)] : [blob(random, 25, 28), blob(random, 32, 30)]
      const lines = hatch(shape, { spacing: 0.7, angle: random(-4, 4) })
      expect(lines.length).toBeGreaterThan(0)
      for (const p of samples(lines)) expect(isInside(shape, p)).toBe(true)
      for (const { points } of lines)
        for (const p of points) expect(distanceToEdge(shape, p)).toBeLessThan(1e-9)
      // Between them they cover the area the shape encloses.
      const area = samplesInside(shape)
      expect((inkLength(lines) * 0.7) / area).toBeGreaterThan(0.93)
      expect((inkLength(lines) * 0.7) / area).toBeLessThan(1.07)
    }
  })

  test("leave holes empty", () => {
    const lines = hatch([...box, rect(3, 3, 4, 4)], { spacing: 1 })
    expect(inkLength(lines)).toBeCloseTo(100 - 16)
  })

  test("carry on across neighbouring cells", () => {
    expect(hatch([rect(0, 0, 5, 10), rect(5, 0, 5, 10)], { spacing: 1 })).toHaveLength(10)
  })

  test("shorter than minLength are dropped", () => {
    const thin = [rect(0, 0, 0.1, 10)]
    expect(hatch(thin, { spacing: 1 })).toEqual([])
    expect(hatch(thin, { spacing: 1, minLength: 0 })).toHaveLength(10)
  })

  test("an empty shape has none", () => {
    expect(hatch([], { spacing: 1 })).toEqual([])
    expect(hatch([], { spacing: 1, anchor: "shape" })).toEqual([])
  })
})

/** The area inside a shape, by counting points on a fine grid. */
const samplesInside = (shape) => {
  let count = 0
  for (let x = 0; x < 60; x += 0.2) for (let y = 0; y < 60; y += 0.2) if (isInside(shape, [x, y])) count++
  return count * 0.04
}

describe("anchor", () => {
  const angle = 0.3
  const spacing = 1.3
  const across = ([x, y]) => (y * Math.cos(angle) - x * Math.sin(angle)) / spacing

  test("on the page, separate shapes line up", () => {
    for (const shape of [[circle(20, 20, 9)], [circle(-61, 37, 12, 5)]])
      for (const { points } of hatch(shape, { spacing, angle })) {
        const k = across(points[0]) - 0.5
        expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-9)
      }
  })

  test("on the shape, they're even about its middle", () => {
    const lines = hatch([rect(3.3, 7.1, 20, 12.4)], { spacing: 1.1, anchor: "shape", offset: 0 })
    const ys = heights(lines)
    expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(2 * (7.1 + 6.2))
    expect(ys.some((y) => Math.abs(y - 13.3) < 1e-9)).toBe(true)
  })

  test("on a point, one goes through it", () => {
    const point = [21.7, 18.2]
    const lines = hatch([circle(20, 20, 9)], { spacing, angle, anchor: point, offset: 0 })
    expect(Math.min(...lines.map(({ points }) => Math.abs(across(points[0]) - across(point))))).toBeLessThan(1e-9)
  })
})

describe("connect", () => {
  test("makes a box one line, down its sides", () => {
    const lines = hatch(box, { spacing: 1, connect: true })
    expect(lines).toHaveLength(1)
    expect(lines[0].points).toHaveLength(20)
  })

  test("only breaks a circle where its edge is nearly level", () => {
    const shape = [circle(30, 30, 20, 720)]
    expect(hatch(shape, { spacing: 0.5 })).toHaveLength(80)
    expect(hatch(shape, { spacing: 0.5, connect: true }).length).toBeLessThan(15)
  })

  test("never leaves the shape", () => {
    const random = makeRandom(8)
    let [before, after] = [0, 0]
    for (let i = 0; i < 40; i++) {
      const shape = i % 2 ? [blob(random, 30, 30)] : [circle(30, 30, 20), circle(33, 30, 8)]
      const terms = { spacing: 0.7, angle: random(-4, 4) }
      const plain = hatch(shape, terms)
      const joined = hatch(shape, { ...terms, connect: true })
      expect(joined.length).toBeLessThan(plain.length)
      expect(inkLength(joined)).toBeGreaterThan(inkLength(plain))
      before += plain.length
      after += joined.length
      for (const p of samples(joined)) expect(isInside(shape, p) || distanceToEdge(shape, p) < 1e-4).toBe(true)
    }
    expect(after).toBeLessThan(before / 3)
  })
})

test("a closed line can be the shape", () => {
  expect(hatch([ring(...box[0])], { spacing: 1 })).toEqual(hatch(box, { spacing: 1 }))
})

test("mistakes are explained", () => {
  expect(() => hatch(box)).toThrow("spacing must be a number above 0")
  expect(() => hatch(box, { spacing: 0 })).toThrow("spacing")
  expect(() => hatch(box, { spacing: 1, angle: "45" })).toThrow("angle")
  expect(() => hatch(box, { spacing: 1, anchor: "local" })).toThrow('anchor must be "page"')
  expect(() => hatch(box, { spacing: 1, connect: 2 })).toThrow("connect must be true or false")
  expect(() => hatch(box, { spacing: 1, gap: 2 })).toThrow('no "gap"')
  expect(() => hatch(box[0], { spacing: 1 })).toThrow("Put a single one in a list")
})
