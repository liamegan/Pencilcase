import { readShape } from "@liamegan1/shared"
import { outlinesOf } from "./region.js"

/** @typedef {import("./index.js").Shape} Shape */

/**
 * Joins shapes into one, without the lines between them. Shapes that overlap or share an
 * edge become one outline, and any that don't touch stay as separate outlines.
 * @param {Iterable<Shape>} shapes
 * @returns {Array<Array<[number, number]>>} One shape, as loops that never cross. Outlines run clockwise on screen, and holes the other way.
 * @throws {TypeError} A `TypeError` when something isn't a shape.
 */
const merge = (shapes) => {
  if (typeof shapes === "string" || typeof shapes?.[Symbol.iterator] !== "function")
    throw new TypeError("shapes must be a list of shapes.")
  // Loops cut holes in others of the same shape, but not in other shapes.
  const each = [...shapes].map((shape, i) =>
    outlinesOf(readShape(shape, `shapes[${i}]`), (turns) => turns % 2 !== 0)
  )
  return outlinesOf(each.flat(), (turns) => turns > 0)
}

export { merge }
