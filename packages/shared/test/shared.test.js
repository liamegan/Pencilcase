import { describe, expect, test } from "vitest"
import * as shared from "../src/index.js"

const { attributesOf, between, checkChoice, checkFlag, checkNumber, checkPoint, checkWhole, fill } = shared
const { lengthOf, noise, pathOf, readLines, segmentDistanceSq, simplifyLine, simplifyLoop } = shared

describe("checks", () => {
  test("pass good values through, and explain bad ones", () => {
    expect(checkNumber("size", 3)).toBe(3)
    expect(checkWhole("count", 2, 1)).toBe(2)
    expect(() => checkNumber("size", NaN)).toThrow("size must be a finite number, not NaN.")
    expect(() => checkNumber("size", "3")).toThrow(RangeError)
    expect(() => checkWhole("count", 1.5, 1)).toThrow("a whole number, 1 or more")
    expect(() => checkChoice("align", "left", ["start", "end"])).toThrow('"start" or "end", not left')
    expect(() => checkFlag("connect", 1)).toThrow("true or false")
    expect(() => checkPoint("home", [1])).toThrow("home must be a point")
  })

  test("fill keeps defaults for what's left out or undefined", () => {
    expect(fill("options", { a: 5, b: undefined }, { a: 1, b: 2 })).toEqual({ a: 5, b: 2 })
    expect(fill("options", undefined, { a: 1 })).toEqual({ a: 1 })
    expect(fill("options", { c: 3 }, { a: 1 }, ["c"])).toEqual({ a: 1, c: 3 })
    expect(() => fill("options", { size: 1 }, { a: 1 }, ["c"])).toThrow('no "size". It can have a, c.')
    expect(() => fill("options", [], {})).toThrow("must be an object")
  })
})

describe("lines", () => {
  test("are copied from lists of points or objects", () => {
    const points = [[0, 0], [5, 0], [5, 5], [0, 0]]
    const [open, closed] = readLines("lines", [points, { points, closed: true, kind: "ring" }])
    expect(open).toEqual({ points, closed: false })
    expect(open.points[0]).not.toBe(points[0])
    expect(closed).toEqual({ points: points.slice(0, 3), closed: true })
    expect(points).toHaveLength(4)
  })

  test("that draw nothing are dropped, but dots stay", () => {
    expect(readLines("lines", [[], [[1, 1]], { points: [[1, 1]] }])).toEqual([])
    expect(readLines("lines", [{ points: [[1, 1], [1, 1]], closed: true }])).toEqual([
      { points: [[1, 1], [1, 1]], closed: false },
    ])
  })

  test("say what's wrong with them", () => {
    expect(() => readLines("lines", "M0 0")).toThrow("lines must be a list of lines")
    expect(() => readLines("lines", ["M0 0L5 5"])).toThrow("strokeLines()")
    expect(() => readLines("lines", [[[0, 0], [1, NaN]]])).toThrow("lines[0] has a point that isn't [x, y]")
    expect(() => readLines("lines", [null])).toThrow("lines[0] must be a list of points")
  })

  test("have lengths, and points between their ends", () => {
    expect(lengthOf([[0, 0], [3, 4], [3, 5]])).toBe(6)
    expect(between([0.1, 0.1], [0.3, 0.3], 1)).toEqual([0.3, 0.3])
    expect(between([0, 0], [4, 8], 0.25)).toEqual([1, 2])
  })
})

describe("simplify", () => {
  const circle = Array.from({ length: 400 }, (_, i) => [50 * Math.cos(i * Math.PI / 200), 50 * Math.sin(i * Math.PI / 200)])

  test.each([["line", simplifyLine], ["loop", simplifyLoop]])("a %s keeps every point within the tolerance", (kind, simplify) => {
    const simple = simplify(circle, 0.1)
    expect(simple.length).toBeLessThan(100)
    const around = kind === "loop" ? [...simple, simple[0]] : simple
    for (const p of circle) {
      const near = Math.min(...around.slice(1).map((b, i) => segmentDistanceSq(...p, ...around[i], ...b)))
      expect(Math.sqrt(near)).toBeLessThanOrEqual(0.1 + 1e-9)
    }
  })

  test("leaves a loop alone if it would collapse", () => {
    const sliver = [[0, 0], [10, 0.001], [20, 0], [10, -0.001]]
    expect(simplifyLoop(sliver, 1)).toBe(sliver)
  })
})

test("SVG text is escaped and tidy", () => {
  expect(attributesOf({ id: 'a"<&', fill: null, width: 0 })).toBe(' id="a&quot;&lt;&amp;" width="0"')
  expect(pathOf({ points: [[-0.0001, 1.23456], [5, 5], [0, 9]], closed: true }, 2)).toBe("M0 1.23L5 5L0 9Z")
})

test("noise is smooth, repeatable and within -1 to 1", () => {
  let most = 0
  for (let i = 0; i < 2000; i++) {
    const [x, y] = [i * 0.37, i * 0.11]
    const here = noise(x, y, 7)
    expect(noise(x, y, 7)).toBe(here)
    expect(Math.abs(noise(x + 0.001, y, 7) - here)).toBeLessThan(0.01)
    most = Math.max(most, Math.abs(here))
  }
  expect(most).toBeGreaterThan(0.6)
  expect(most).toBeLessThanOrEqual(1)
  expect(noise(0.5, 0.5, 1)).not.toBe(noise(0.5, 0.5, 2))
})
