import { dropRepeat, isPoint, readPoints } from "./lines.js"

/**
 * @typedef {Array<[number, number]>} Loop
 */

/**
 * A shape's loops. Those with fewer than three points enclose nothing, and are dropped.
 * @type {(shape: any, name?: string) => Loop[]}
 */
const readShape = (shape, name = "shape") => {
  if (typeof shape === "string" || typeof shape?.[Symbol.iterator] !== "function")
    throw new TypeError(`${name} must be a list of loops. Put a single one in a list: [loop].`)
  const loops = [...shape]
  if (isPoint(loops[0]))
    throw new TypeError(`${name} must be a list of loops. Put a single one in a list: [points].`)
  return loops
    .map((loop, i) => {
      const points = readPoints(`${name}[${i}]`, loop)
      if (!Array.isArray(loop) && !loop.closed)
        throw new TypeError(`${name}[${i}] is an open line, so it has no inside.`)
      dropRepeat(points)
      return points
    })
    .filter((points) => points.length > 2)
}

export { readShape }
