import { describe, expect, it } from "vitest"
import { pack, packMotifs } from "@liamegan1/scatter"

const box = [[0, 0], [100, 0], [100, 60], [0, 60]]
const hole = [[30, 20], [60, 20], [60, 45], [30, 45]]
const el = [[[0, 0], [4, 0], [4, 10], [12, 10], [12, 14], [0, 14]]]
const star = [
  Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2
    const r = i % 2 ? 3 : 7
    return [r * Math.sin(a), -r * Math.cos(a)]
  }),
]
const circle = (r) => Array.from({ length: 32 }, (_, i) => [r * Math.cos((i / 32) * Math.PI * 2), r * Math.sin((i / 32) * Math.PI * 2)])
const ring = [circle(8), circle(6)]

const sidesOf = (loops) => loops.flatMap((loop) => loop.map((a, i) => [a, loop[(i + 1) % loop.length]]))

const toSegment = ([x, y], [[ax, ay], [bx, by]]) => {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(ax + dx * t - x, ay + dy * t - y)
}

const crosses = ([a, b], [c, d]) => {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)
}

/** The exact space between two sets of loops, or 0 if any lines cross. */
const between = (p, q) => {
  let least = Infinity
  for (const s of sidesOf(p))
    for (const t of sidesOf(q)) {
      if (crosses(s, t)) return 0
      least = Math.min(least, toSegment(s[0], t), toSegment(s[1], t), toSegment(t[0], s), toSegment(t[1], s))
    }
  return least
}

const isInside = (loops, [x, y]) =>
  sidesOf(loops).filter(([[ax, ay], [bx, by]]) => ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)).length % 2 === 1

const loopsOf = ({ lines }) => lines.filter(({ closed }) => closed).map(({ points }) => points)

/** Checks everything that a packing promises. */
const expectPacked = (shape, placed, gap) => {
  const all = placed.map(loopsOf)
  all.forEach((loops, i) => {
    expect(isInside(shape, loops[0][0])).toBe(true)
    expect(between(shape, loops)).toBeGreaterThanOrEqual(gap - 1e-9)
    for (const [corner] of shape) expect(isInside(loops, corner)).toBe(false)
    for (const other of all.slice(i + 1)) {
      expect(between(loops, other)).toBeGreaterThanOrEqual(gap - 1e-9)
      expect(isInside(loops, other[0][0]) || isInside(other, loops[0][0])).toBe(false)
    }
  })
}

describe("packMotifs", () => {
  it("never overlaps motifs or crosses an edge, and leaves the gap", () => {
    for (const [motifs, gap] of [[[el, star], 0.5], [[star], 0], [[ring, star, el], 0.3]]) {
      const placed = packMotifs([box, hole], motifs, { min: 0.4, max: 1.5, gap })
      expect(placed.length).toBeGreaterThan(20)
      expectPacked([box, hole], placed, gap)
    }
  })

  it("keeps to the scales given, and uses every motif", () => {
    const placed = packMotifs([box], [el, star], { min: 0.5, max: 1.2 })
    for (const { scale } of placed) {
      expect(scale).toBeGreaterThanOrEqual(0.5)
      expect(scale).toBeLessThanOrEqual(1.2)
    }
    expect(new Set(placed.map(({ motif }) => motif))).toEqual(new Set([0, 1]))
    expect(packMotifs([box], [star], { min: 1, max: 1 }).every(({ scale }) => scale === 1)).toBe(true)
  })

  it("puts lines where position, scale and rotation say", () => {
    const vein = [[2, 2], [2, 12]]
    const placed = packMotifs([box], [{ shape: el, lines: [vein] }], { min: 0.5, max: 1.5, gap: 1 })
    for (const { position: [x, y], scale, rotation, lines } of placed) {
      const [cos, sin] = [Math.cos(rotation) * scale, Math.sin(rotation) * scale]
      const at = ([px, py]) => [expect.closeTo(x + px * cos - py * sin), expect.closeTo(y + px * sin + py * cos)]
      expect(lines).toEqual([
        { points: el[0].map(at), closed: true },
        { points: vein.map(at), closed: false },
      ])
    }
  })

  it("can keep motifs the way up they were drawn", () => {
    const placed = packMotifs([box], [el], { min: 0.5, max: 1.5, rotate: false })
    expect(placed.length).toBeGreaterThan(10)
    expect(placed.every(({ rotation }) => rotation === 0)).toBe(true)
  })

  it("fills holes in motifs", () => {
    const placed = packMotifs([box], [ring, star], { min: 0.2, max: 2, gap: 0.2 })
    const rings = placed.filter(({ motif }) => motif === 0)
    const inRing = placed.some((one) =>
      rings.some((other) => other !== one && isInside([loopsOf(other)[1]], loopsOf(one)[0][0]))
    )
    expect(inRing).toBe(true)
  })

  it("fits closer than circles round the same motif", () => {
    const area = (loop) => Math.abs(loop.reduce((sum, [x, y], i) => sum + x * loop[(i + 1) % loop.length][1] - loop[(i + 1) % loop.length][0] * y, 0)) / 2
    const covered = packMotifs([box], [star], { min: 0.2, max: 1.5 }).reduce((sum, one) => sum + area(loopsOf(one)[0]), 0)
    const inCircles = pack([box], { min: 1.4, max: 10.5 }).reduce((sum, { radius }) => sum + area(star[0]) * (radius / 7) ** 2, 0)
    expect(covered).toBeGreaterThan(inCircles * 1.2)
  })

  it("gives the same result for a seed, and another for another", () => {
    const at = (seed) => packMotifs([box], [star, el], { min: 0.6, max: 1.5, seed })
    expect(at(3)).toEqual(at(3))
    expect(at(3)).not.toEqual(at(4))
  })

  it("gives nothing when nothing fits, and changes nothing passed in", () => {
    expect(packMotifs([], [star], { min: 1, max: 2 })).toEqual([])
    expect(packMotifs([[[0, 0], [5, 0], [5, 5]]], [star], { min: 1, max: 2 })).toEqual([])
    const before = structuredClone(star)
    packMotifs([box], [star], { min: 1, max: 1 })
    expect(star).toEqual(before)
  })

  it("explains what's wrong", () => {
    const sizes = { min: 1, max: 2 }
    expect(() => packMotifs([box], [], sizes)).toThrow(/at least one motif/)
    expect(() => packMotifs([box], star, sizes)).toThrow(/motifs\[0\] must be a list of loops/)
    expect(() => packMotifs([box], [{ shape: star, colour: "red" }], sizes)).toThrow(/no "colour"/)
    expect(() => packMotifs([box], [null], sizes)).toThrow(/motifs\[0\] must be an object/)
    expect(() => packMotifs([box], [[[[0, 0], [1, 0]]]], sizes)).toThrow(/no area/)
    expect(() => packMotifs([box], [star], { min: 2, max: 1 })).toThrow(/at least min/)
    expect(() => packMotifs([box], [star])).toThrow(/min must be/)
    expect(() => packMotifs([box], [star], { ...sizes, rotate: 1 })).toThrow(/rotate must be true or false/)
  })
})
