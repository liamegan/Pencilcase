import { checkNotNegative, checkPositive } from "@liamegan1/shared"

/** Defaults for the options that aren't about the page. Lengths are in page units. */
const DEFAULTS = {
  margin: 0,
  tolerance: 1e-4,
  maxPrimitives: 60000,
  maxVertices: 100000,
}

/**
 * Fills in defaults, checks every value and works out the area inside the margins.
 * @param {import("./index.js").Options} options
 */
const resolveOptions = (options) => {
  const given = Object.entries(options ?? {}).filter(([, value]) => value !== undefined)
  const { width, height, margin, tolerance, maxPrimitives, maxVertices, types = {} } =
    /** @type {typeof DEFAULTS & import("./index.js").Options} */ ({
      ...DEFAULTS,
      ...Object.fromEntries(given),
    })
  checkPositive("width", width)
  checkPositive("height", height)
  checkNotNegative("margin", margin)
  if (margin * 2 >= Math.min(width, height))
    throw new RangeError("margin leaves no room on the page.")
  checkPositive("tolerance", tolerance)
  checkPositive("maxPrimitives", maxPrimitives)
  checkPositive("maxVertices", maxVertices)
  return {
    width,
    height,
    tolerance,
    maxPrimitives,
    maxVertices,
    types,
    bounds: { x0: margin, y0: margin, x1: width - margin, y1: height - margin },
  }
}

export { resolveOptions }
