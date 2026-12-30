import { dropRepeat, isPoint, readPoints } from "@liamegan1/shared"

/**
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {Array<[number, number]>} Loop
 */

/**
 * A shape's loops. Those with fewer than three points enclose nothing, and are dropped.
 * @param {Shape} shape
 * @returns {Loop[]}
 * @throws {TypeError}
 */
const readShape = (shape) => {
  if (typeof shape === "string" || typeof shape?.[Symbol.iterator] !== "function")
    throw new TypeError("shape must be a list of loops. Put a single one in a list: [loop].")
  const loops = [...shape]
  if (isPoint(loops[0]))
    throw new TypeError("shape must be a list of loops. Put a single one in a list: [points].")
  return loops
    .map((loop, i) => {
      const points = readPoints(`shape[${i}]`, loop)
      if (!Array.isArray(loop) && !(/** @type {any} */ (loop).closed))
        throw new TypeError(`shape[${i}] is an open line, so it has no inside.`)
      dropRepeat(points)
      return points
    })
    .filter((points) => points.length > 2)
}

export { readShape }
