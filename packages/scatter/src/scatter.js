import { Edges, checkPositive, fill, readShape } from "@liamegan1/shared"
import { CircleIndex } from "./circle-index.js"
import { randomFrom, visitSpots } from "./random.js"

/**
 * @typedef {import("./index.js").ScatterOptions} ScatterOptions
 * @typedef {import("./index.js").Shape} Shape
 */

// How many times to look for room beside each point.
const TRIES = 30
// Where to look for the smallest spacing, along each side of the shape.
const SAMPLES = 48

/** @type {(value: unknown) => (x: number, y: number) => number} */
const readSpacing = (value) => {
  if (typeof value === "number") {
    checkPositive("spacing", value)
    return () => value
  }
  if (typeof value !== "function") throw new TypeError("spacing must be a number, or a function of x and y.")
  return (x, y) => {
    const spacing = value(x, y)
    return spacing > 0 ? spacing : Infinity
  }
}

/**
 * Fills a shape with points that are evenly spread, but not in a pattern. None are closer
 * than the spacing, and there's hardly anywhere left that another would fit. The same
 * input always gives the same points.
 *
 * This is Bridson's method, from "Fast Poisson disk sampling in arbitrary dimensions"
 * (2007), started again wherever it couldn't reach.
 * @param {Shape} shape
 * @param {ScatterOptions} options
 * @returns {Array<[number, number]>}
 * @throws {RangeError} A `RangeError` when an option is out of range.
 * @throws {TypeError} A `TypeError` when it isn't a shape, or an option isn't known.
 */
const scatter = (shape, options) => {
  const { seed } = fill("options", options, { seed: 1 }, ["spacing"])
  const edges = new Edges(readShape(shape))
  const spacingAt = readSpacing(options?.spacing)
  const random = randomFrom(seed)
  const { bounds } = edges
  if (!bounds) return []

  const { x0, y0, x1, y1 } = bounds
  let smallest = Infinity
  for (let i = 0; i <= SAMPLES; i++)
    for (let j = 0; j <= SAMPLES; j++)
      smallest = Math.min(smallest, spacingAt(x0 + ((x1 - x0) * i) / SAMPLES, y0 + ((y1 - y0) * j) / SAMPLES))
  if (smallest === Infinity) return []

  /** @type {Array<[number, number]>} */
  const points = []
  // Each point has a circle half its spacing wide, and circles can't overlap.
  const circles = new CircleIndex()
  /** @type {(x: number, y: number) => boolean} */
  const add = (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false
    const radius = spacingAt(x, y) / 2
    if (radius === Infinity || circles.room(x, y, radius, radius) < radius) return false
    if (!edges.contains(x, y)) return false
    circles.add(x, y, radius)
    points.push([x, y])
    return true
  }

  /** Spreads out from the newest point until there's no room beside any. */
  const spread = () => {
    const active = [points[points.length - 1]]
    while (active.length) {
      const i = Math.floor(random() * active.length)
      const [x, y] = active[i]
      const spacing = spacingAt(x, y)
      let tries = TRIES
      while (tries > 0) {
        const angle = random() * Math.PI * 2
        // Between one and two spacings away, and as likely to be anywhere in that ring.
        const away = spacing * Math.sqrt(1 + 3 * random())
        if (add(x + away * Math.cos(angle), y + away * Math.sin(angle))) break
        tries--
      }
      if (tries) active.push(points[points.length - 1])
      else {
        active[i] = active[active.length - 1]
        active.pop()
      }
    }
  }

  // Trying everywhere finds separate parts of the shape, and places cut off by a gap.
  visitSpots(bounds, smallest / 2, random, (x, y) => {
    if (add(x, y)) spread()
  })
  return points
}

export { scatter }
