import { noise as noiseAt } from "@liamegan1/shared"

/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {{values: Float32Array, max: number}} Depths
 */

// Steps between no blur and the deepest blur; more is smoother and slower.
const BLUR_LEVELS = 6

/**
 * Box blur along rows with a fractional radius, writing the result transposed.
 * @type {(from: Float32Array, to: Float32Array, w: number, h: number, radius: number) => void}
 */
const boxBlurTransposed = (from, to, w, h, radius) => {
  const r = Math.floor(radius)
  const edge = radius - r
  const width = 2 * radius + 1
  for (let y = 0; y < h; y++) {
    const row = y * w
    const at = (/** @type {number} */ x) => from[row + (x < 0 ? 0 : x >= w ? w - 1 : x)]
    let sum = 0
    for (let x = -r; x <= r; x++) sum += at(x)
    for (let x = 0; x < w; x++) {
      to[x * h + y] = (sum + edge * (at(x - r - 1) + at(x + r + 1))) / width
      sum += at(x + r + 1) - at(x - r)
    }
  }
}

/**
 * Near-Gaussian blur: three box blurs each way.
 * @type {(values: Float32Array, grid: Grid, sigma: number) => Float32Array}
 */
const blur = (values, { cols, rows }, sigma) => {
  const radius = (Math.sqrt(4 * sigma * sigma + 1) - 1) / 2
  let from = values.slice()
  let to = new Float32Array(values.length)
  for (let pass = 0; pass < 6; pass++) {
    if (pass % 2) boxBlurTransposed(from, to, rows, cols, radius)
    else boxBlurTransposed(from, to, cols, rows, radius)
    ;[from, to] = [to, from]
  }
  return from
}

/**
 * Blurs each sample by an amount proportional to its own smoothed depth. Using the raw
 * depth instead would carry its creases through as notches in the rings.
 * @type {(depths: Depths, grid: Grid, amount: number) => Float32Array}
 */
const smoothByDepth = ({ values, max }, grid, amount) => {
  const depthStep = max / BLUR_LEVELS
  const out = values.slice()
  const solved = new Uint8Array(out.length)
  let previous = values
  for (let k = 1; k <= BLUR_LEVELS; k++) {
    // Blurs add in quadrature, so each level only tops up the last.
    const sigma = amount * depthStep * Math.sqrt(k * k - (k - 1) * (k - 1))
    const current = blur(previous, grid, sigma)
    for (let i = 0; i < out.length; i++) {
      if (solved[i] || values[i] <= 0) continue
      // The answer is where the blurred depth meets the depth that asks for that blur.
      const above = previous[i] - (k - 1) * depthStep
      const below = current[i] - k * depthStep
      if (below > 0) continue
      out[i] = (k - 1 + above / (above - below)) * depthStep
      solved[i] = 1
    }
    previous = current
  }
  return out
}

/**
 * Distorts a distance field more the deeper it goes, leaving the outline alone. It stays
 * a single field, so rings contoured from it never cross.
 * @param {Depths} field
 * @param {Grid} grid
 * @param {Object} settings
 * @param {number} settings.smooth Blur radius as a share of depth.
 * @param {{strength: number, size: number}} settings.noise
 * @param {number} settings.seed
 * @returns {Depths}
 */
const deformField = (field, grid, { smooth, noise: { strength, size }, seed }) => {
  if (!field.max || (!smooth && !strength)) return field
  const values = smooth ? smoothByDepth(field, grid, smooth) : field.values.slice()
  const frequency = grid.cell / size

  let max = 0
  for (let i = 0; i < values.length; i++) {
    const depth = field.values[i] / field.max
    // Waves are infinite where they never arrive.
    if (depth <= 0 || depth === Infinity) continue
    if (strength) {
      const x = (i % grid.cols) * frequency
      const y = Math.floor(i / grid.cols) * frequency
      const v = (noiseAt(x, y, seed) * 2 + noiseAt(x * 2, y * 2, seed + 1)) / 3
      // Scaling rather than adding keeps the inside positive, so the outline holds.
      values[i] *= 1 + strength * depth * v
    }
    if (values[i] > max) max = values[i]
  }
  return { values, max }
}

export { deformField }
