import { checkNumber, readShape, simplifyLoop } from "@liamegan1/shared"
import { outlinesOf } from "./region.js"

/**
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {Array<[number, number]>} Loop
 */

// How far a curve's straight lines may stray from it.
const FLATNESS = 0.01

/**
 * Moves each edge outwards, and turns round the corners this opens. Where a corner closes up
 * instead, it goes by way of the corner itself. That puts everywhere within the distance on
 * the new side, so what's left is exact however the edges cross.
 * @type {(loop: Loop, outwards: number) => Loop}
 */
const moveLoop = (loop, outwards) => {
  const size = Math.abs(outwards)
  const widest = 2 * Math.acos(Math.max(0, 1 - FLATNESS / size))
  const edges = loop.map(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length]
    const length = Math.hypot(bx - ax, by - ay)
    return { b: loop[(i + 1) % loop.length], x: (bx - ax) / length, y: (by - ay) / length }
  })
  return edges.flatMap(({ b: [bx, by], x, y }, i) => {
    const next = edges[(i + 1) % edges.length]
    const turn = Math.atan2(x * next.y - y * next.x, x * next.x + y * next.y)
    /** @type {(x: number, y: number) => [number, number]} */
    const moved = (x, y) => [bx + y * outwards, by - x * outwards]
    if (turn * outwards <= 0) return [moved(x, y), [bx, by], moved(next.x, next.y)]
    const steps = Math.max(1, Math.ceil(Math.abs(turn) / widest))
    return Array.from({ length: steps + 1 }, (_, k) => {
      if (k === steps) return moved(next.x, next.y)
      const [cos, sin] = [Math.cos((turn * k) / steps), Math.sin((turn * k) / steps)]
      return moved(x * cos - y * sin, x * sin + y * cos)
    })
  })
}

/**
 * Shrinks a shape by the same distance all the way round, holes included. A shape can split
 * into several, or vanish. A distance below 0 makes it larger instead, with rounded corners.
 * @param {Shape} shape
 * @param {number} distance How far to move the edge.
 * @returns {Array<Array<[number, number]>>} The new shape, as loops that never cross. Outlines run clockwise on screen, and holes the other way. It's empty when nothing is left.
 * @throws {RangeError} A `RangeError` when the distance isn't a finite number.
 * @throws {TypeError} A `TypeError` when it isn't a shape.
 */
const inset = (shape, distance) => {
  checkNumber("distance", distance)
  const loops = readShape(shape)
  // Points too close to matter would only slow it down.
  const given = distance ? loops.map((loop) => simplifyLoop(loop, FLATNESS)) : loops
  const outlines = outlinesOf(given, (turns) => turns % 2 !== 0)
  if (!distance) return outlines
  return outlinesOf(
    outlines.map((loop) => moveLoop(loop, -distance)),
    (turns) => turns > 0
  )
}

export { inset }
