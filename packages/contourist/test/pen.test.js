import { describe, expect, test } from "vitest"
import { fromCoverage, pens, trace } from "../src/index.js"
import { cover } from "./shapes.js"
import fixtures from "./fixtures/pen.json"

const shapeFrom = (name, size) => fromCoverage({ data: cover(name, size), width: size, height: size })

/** The pen works in degrees. */
const radians = (degrees) => (degrees * Math.PI) / 180

/** The options that the inward-contours pen's settings amount to. */
const optionsFrom = (o, obstacle) => {
  const s = {
    spacing: 24, hatchSpacing: 16, hatchLength: 0.8, hatchAngle: 0, hatchJitter: 0.3,
    noise: 0, wobbleStart: 0, wobbleEnd: 0, gapsStart: 0, gapsEnd: 0, gapSize: 25, ...o,
  }
  const hatchOf = (terms) => ({
    spacing: terms.hatchSpacing, length: terms.hatchLength, angle: radians(terms.hatchAngle), jitter: terms.hatchJitter,
  })
  const kinds = (terms) => ["rings", "spiral", "hatching", "skeleton", "outline"].filter((k) => terms[k])
  return {
    width: 1000,
    height: 1000,
    resolution: 128,
    tolerance: 0.15,
    spacing: s.spacing,
    growth: s.growth,
    draw: kinds({ rings: true, ...s }),
    from: s.from
      ? { facing: 0, spread: radians(s.spread ?? 60), stopAtWalls: s.stopAtWalls ?? true, obstacle: s.obstacleSends }
      : "outline",
    obstacle,
    outside: s.outside && {
      draw: kinds(s.outside), spacing: s.outside.spacing, growth: 1, hatch: hatchOf(s.outside),
    },
    smooth: s.smooth,
    twist: s.twist && radians(s.twist),
    noise: { strength: s.noise, size: 180 },
    hatch: hatchOf(s),
    prune: 20,
    splitSpiral: s.spiralFade,
    length: { start: s.lengthStart, end: s.lengthEnd, from: s.lengthFrom, vary: s.lengthVary },
    wobble: { start: s.wobbleStart, end: s.wobbleEnd, size: 25, vary: 0.3 },
    gaps: {
      pen: pens[s.pen ?? "drift"], start: s.gapsStart, end: s.gapsEnd, size: s.gapSize, sample: 1.5, minStroke: 2,
    },
    buildUp: s.buildUp,
  }
}

// Recorded from the inward-contours pen before its engine moved here.
test.each(fixtures)("matches the pen: $name", ({ shape, obstacle, options, expected }) => {
  const drawing = trace(
    shapeFrom(shape, 128),
    optionsFrom(options, obstacle ? shapeFrom(obstacle, 128) : undefined)
  )
  const layers = {}
  for (const line of drawing.lines) {
    const name = line.side === "outside" ? `outside-${line.kind}` : line.kind
    ;(layers[name] ??= []).push(line)
  }
  expect(Object.keys(layers)).toEqual(Object.keys(expected).filter((k) => expected[k].length))

  for (const [name, lines] of Object.entries(layers)) {
    expect(lines, name).toHaveLength(expected[name].length)
    lines.forEach((line, i) => {
      const want = expected[name][i]
      const points = (line.closed ? [...line.points, line.points[0]] : line.points).flat()
      expect(points, `${name} ${i}`).toHaveLength(want.points.length)
      const worst = Math.max(...points.map((v, k) => Math.abs(v - want.points[k])))
      expect(worst, `${name} ${i}`).toBeLessThan(0.011)
      expect(line.depth).toBeCloseTo(want.depth, 3)
    })
  }
})

describe("broken lines", () => {
  const shape = shapeFrom("splat", 128)
  const page = { width: 1000, height: 1000, resolution: 128, spacing: 40 }
  const settings = [
    ["gaps", { gaps: { end: 0.6 } }],
    ["gaps and wobble", { gaps: { end: 0.6 }, wobble: { end: 8 } }],
    ["part lines", { length: { end: 0.3, vary: 0.5 } }],
    ["part lines with gaps and wobble", { length: { end: 0.5 }, gaps: { end: 0.4 }, wobble: { start: 3 } }],
    ["waves", { from: {}, length: { end: 0.5 }, gaps: { end: 0.5 } }],
  ]

  test.each(settings)("know where they were: %s", (_, options) => {
    const { lines } = trace(shape, { ...page, ...options })
    const parts = lines.filter((line) => line.whole !== line)
    expect(parts.length).toBeGreaterThan(2)
    for (const part of parts) {
      const [x, y] = part.points[0]
      const at = part.whole.at(part.start)
      expect(Math.hypot(at.x - x, at.y - y)).toBeLessThan(1.5)
      const half = part.whole.at(part.start + part.length / 2)
      const middle = part.at(part.length / 2)
      expect(Math.hypot(half.x - middle.x, half.y - middle.y)).toBeLessThan(4)
    }
  })

  test("share a source with their other parts only", () => {
    const { lines } = trace(shape, { ...page, gaps: { start: 0.5 } })
    const sources = new Map()
    for (const line of lines) sources.set(line.source, [...(sources.get(line.source) ?? []), line])
    expect(sources.size).toBeLessThan(lines.length)
    for (const parts of sources.values()) {
      expect(new Set(parts.map((p) => p.step)).size).toBe(1)
      const drawn = parts.reduce((sum, p) => sum + p.length, 0)
      expect(drawn).toBeLessThanOrEqual(parts[0].whole.length * 1.001)
    }
  })
})
