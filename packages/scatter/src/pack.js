import { checkNotNegative, checkNumber, checkPositive, edgeDistance, Edges, fill, readShape } from "@liamegan1/shared"
import { CircleIndex } from "./circle-index.js"
import { randomFrom, visitSpots } from "./random.js"

/**
 * @typedef {import("./index.js").Circle} Circle
 * @typedef {import("./index.js").PackOptions} PackOptions
 * @typedef {import("./index.js").Shape} Shape
 */

// Circles are placed in rounds, each allowing them to be this much smaller than the last.
const SHRINK = 0.85
// How far apart to look for room, as a share of the smallest circle in a round.
const LOOK = 0.5
// The last round looks closer, as gaps it misses stay empty.
const LAST_LOOK = 0.25
// The fewest sides a circle is drawn with, and how far its sides may cut inside it.
const SIDES = 48
const FLATNESS = 0.02

/** @type {(x: number, y: number, radius: number) => Circle} */
const circleOf = (x, y, radius) => {
  const needed = radius > FLATNESS ? Math.PI / Math.acos(1 - FLATNESS / radius) : 0
  const sides = Math.max(SIDES, Math.ceil(needed))
  return {
    centre: [x, y],
    radius,
    points: Array.from({ length: sides }, (_, i) => {
      const angle = (i / sides) * Math.PI * 2
      return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)]
    }),
    closed: true,
  }
}

/**
 * Fills a shape with circles that don't overlap or cross its edge. The largest go in
 * first, then smaller ones fill the room between them. The same input always gives the
 * same circles.
 * @param {Shape} shape
 * @param {PackOptions} options
 * @returns {Circle[]} Roughly from largest to smallest.
 * @throws {RangeError} A `RangeError` when an option is out of range.
 * @throws {TypeError} A `TypeError` when it isn't a shape, or an option isn't known.
 */
const pack = (shape, options) => {
  const { gap, seed } = fill("options", options, { gap: 0, seed: 1 }, ["min", "max"])
  const loops = readShape(shape)
  const min = checkPositive("min", options?.min)
  const max = checkNumber("max", options.max, (v) => v >= min, `at least min, which is ${min}`)
  checkNotNegative("gap", gap)
  const random = randomFrom(seed)
  const { bounds } = new Edges(loops)
  if (!bounds) return []

  const toEdge = edgeDistance(loops)
  const placed = new CircleIndex()
  /** @type {Circle[]} */
  const circles = []
  // No circle can be wider than the shape's narrower side.
  const widest = Math.min(bounds.x1 - bounds.x0, bounds.y1 - bounds.y0) / 2 - gap
  let most = Math.min(max, widest)
  while (most >= min) {
    const least = Math.max(min, most * SHRINK)
    const [from, to] = [least + gap, most + gap]
    visitSpots(bounds, least * (least === min ? LAST_LOOK : LOOK), random, (x, y) => {
      const room = placed.room(x, y, from, to)
      if (room < from) return
      const radius = Math.min(room, -toEdge(x, y)) - gap
      if (radius < least) return
      placed.add(x, y, radius)
      circles.push(circleOf(x, y, radius))
    })
    if (least === min) break
    most = least
  }
  return circles
}

export { pack }
