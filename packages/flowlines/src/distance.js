import { edgeDistance, readShape } from "@liamegan1/shared"

/**
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {import("./index.js").Surface} Surface
 */

/**
 * A surface that's how far each point is from a shape's edge: 0 on the edge, larger
 * further out, and negative inside. Its {@link slope} points straight away from the edge,
 * and its {@link curl} runs alongside it.
 * @param {Shape} shape
 * @returns {Surface}
 * @throws {TypeError} A `TypeError` when it isn't a shape.
 */
const distance = (shape) => edgeDistance(readShape(shape))

export { distance }
