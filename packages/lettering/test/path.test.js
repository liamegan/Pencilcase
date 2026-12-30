import { describe, expect, test } from "vitest"
import { linesFromPath } from "../src/path.js"

const open = (...points) => ({ points, closed: false })
const read = (path, flatness = 0.01) => linesFromPath(path, flatness)

describe("straight lines", () => {
  test("absolute and relative", () => {
    const square = open([10, 10], [20, 10], [20, 20], [10, 20])
    expect(read("M10 10 L20 10 L20 20 L10 20")).toEqual([square])
    expect(read("M10 10H20V20H10")).toEqual([square])
    expect(read("m10 10h10v10h-10")).toEqual([square])
    // Numbers that carry on after a move are lines, and don't need spaces.
    expect(read("m10,10 10,0 0,10-10,0")).toEqual([square])
    expect(read("M10 10 20 10 20 20 10 20")).toEqual([square])
  })

  test("several, and closed ones", () => {
    expect(read("M0 0L5 0ZM9 9")).toEqual([open([0, 0], [5, 0])])
    expect(read("M0 0L5 0L5 5L0 0Z m1 1l1 0")).toEqual([
      { points: [[0, 0], [5, 0], [5, 5]], closed: true }, open([1, 1], [2, 1]),
    ])
    // Drawing can carry on from where a closed line began.
    expect(read("M1 1L5 1L5 5Zl0 3")[1]).toEqual(open([1, 1], [1, 4]))
  })

  test("numbers in every form", () => {
    expect(read("M.5.5L1e1-2.5E-1")).toEqual([open([0.5, 0.5], [10, -0.25])])
  })
})

describe("curves", () => {
  const cubic = (p, t) => [0, 1].map((k) => (1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t * t * p[2][k] + t ** 3 * p[3][k])
  const distance = ([x, y], points) =>
    Math.min(...points.slice(1).map(([bx, by], i) => {
      const [ax, ay] = points[i]
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
      return Math.hypot(ax + dx * t - x, ay + dy * t - y)
    }))
  const curve = [[0, 0], [100, 0], [-20, 80], [60, 90]]

  test.each([10, 1, 0.01])("stay within a flatness of %d", (flatness) => {
    const [{ points }] = read("M0 0C100 0 -20 80 60 90", flatness)
    for (let t = 0; t <= 1; t += 0.001) expect(distance(cubic(curve, t), points)).toBeLessThanOrEqual(flatness)
    expect([points[0], points.at(-1)]).toEqual([[0, 0], [60, 90]])
    expect(points.length).toBeLessThan(6 + 20 / Math.sqrt(flatness))
  })

  test("smooth ones mirror the last handle", () => {
    expect(read("M0 0C0 5 5 10 10 10S20 5 20 0")).toEqual(read("M0 0C0 5 5 10 10 10C15 10 20 5 20 0"))
    expect(read("M0 0c0 5 5 10 10 10s10 -5 10 -10")).toEqual(read("M0 0C0 5 5 10 10 10S20 5 20 0"))
    expect(read("M0 0Q5 10 10 0T20 0")).toEqual(read("M0 0Q5 10 10 0Q15 -10 20 0"))
    // With nothing to mirror, the handle is where the pen is.
    expect(read("M0 0L10 0S20 5 20 10")).toEqual(read("M0 0L10 0C10 0 20 5 20 10"))
    expect(read("M0 0Q5 10 10 0S20 5 20 10")).toEqual(read("M0 0Q5 10 10 0C10 0 20 5 20 10"))
  })
})

test("what it can't read is explained", () => {
  expect(() => read("M0 0A5 5 0 0 1 9 9")).toThrow('at "A"')
  expect(() => read("M0 0L5")).toThrow('at "L"')
  expect(() => read("5 5")).toThrow(TypeError)
  expect(() => read("M0 0L5 5Z 3 3")).toThrow('at "Z"')
  expect(read("")).toEqual([])
})
