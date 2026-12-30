import { checkPositive, checkWhole, fill, noise as noiseAt } from "@liamegan1/shared"

/**
 * @typedef {import("./index.js").Field} Field
 * @typedef {import("./index.js").NoiseOptions} NoiseOptions
 * @typedef {import("./index.js").Surface} Surface
 * @typedef {import("./index.js").SurfaceOptions} SurfaceOptions
 */

/** @type {(name: string, value: unknown) => void} */
const checkFunction = (name, value) => {
  if (typeof value !== "function") throw new TypeError(`${name} must be a function of x and y.`)
}

/**
 * Smooth hills and valleys, from about -1 to 1, that are the same every time.
 * @param {NoiseOptions} options
 * @returns {Surface}
 * @throws {RangeError} A `RangeError` when an option is out of range.
 * @throws {TypeError} A `TypeError` when an option isn't known.
 */
const noise = (options) => {
  const { seed, octaves } = fill("options", options, { seed: 1, octaves: 2 }, ["scale"])
  const scale = checkPositive("scale", options?.scale)
  checkWhole("seed", seed, 0)
  checkWhole("octaves", octaves, 1)
  const total = 2 - 2 ** (1 - octaves)
  return (x, y) => {
    let sum = 0
    let size = scale
    let strength = 1
    for (let octave = 0; octave < octaves; octave++) {
      // This noise is 0 at every whole number, so shift each octave to keep those apart.
      const shift = octave * 0.37
      sum += strength * noiseAt(x / size + shift, y / size + shift, seed + octave * 7919)
      size /= 2
      strength /= 2
    }
    return sum / total
  }
}

/**
 * A field from angles.
 * @param {number | Surface} angle In radians. 0 points right, and larger angles turn clockwise on screen. A single number gives straight lines.
 * @returns {Field}
 * @throws {TypeError} A `TypeError` when it isn't a number or a function.
 */
const angles = (angle) => {
  if (typeof angle === "number" && Number.isFinite(angle)) {
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
    return () => [dx, dy]
  }
  checkFunction("angle", angle)
  const angleAt = /** @type {Surface} */ (angle)
  return (x, y) => {
    const a = angleAt(x, y)
    return [Math.cos(a), Math.sin(a)]
  }
}

/**
 * A field that runs straight uphill, at right angles to a surface's contours. With
 * {@link distance}, that's straight out from a shape's edge.
 * @param {Surface} surface
 * @param {SurfaceOptions} [options]
 * @returns {Field}
 * @throws {RangeError} A `RangeError` when `step` isn't above 0.
 * @throws {TypeError} A `TypeError` when `surface` isn't a function, or an option isn't known.
 */
const slope = (surface, options) => {
  checkFunction("surface", surface)
  const { step } = fill("options", options, { step: 0.01 })
  checkPositive("step", step)
  return (x, y) => [
    (surface(x + step, y) - surface(x - step, y)) / (2 * step),
    (surface(x, y + step) - surface(x, y - step)) / (2 * step),
  ]
}

/**
 * A field that runs along a surface's contours, like paths that stay level round a hill.
 * Lines that follow it never bunch up or spread out as they go, except where the surface
 * gets steeper or flatter.
 * @param {Surface} surface
 * @param {SurfaceOptions} [options]
 * @returns {Field}
 * @throws {RangeError} A `RangeError` when `step` isn't above 0.
 * @throws {TypeError} A `TypeError` when `surface` isn't a function, or an option isn't known.
 */
const curl = (surface, options) => {
  const uphill = slope(surface, options)
  return (x, y) => {
    const [dx, dy] = uphill(x, y)
    return [dy, -dx]
  }
}

export { angles, checkFunction, curl, noise, slope }
