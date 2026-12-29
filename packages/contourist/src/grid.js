/**
 * @typedef {Object} Grid The samples that fields are measured on, which are square.
 * @property {number} cols
 * @property {number} rows
 * @property {number} cell Size of a sample, in page units.
 * @property {number} width Of the page.
 * @property {number} height Of the page.
 */

/** @typedef {[number, number]} Point */

/**
 * @param {number} width
 * @param {number} height
 * @param {number} resolution Samples along the longer side.
 * @returns {Grid}
 */
const makeGrid = (width, height, resolution) => {
  const cell = Math.max(width, height) / resolution
  // Rounding errors mustn't add a sample to a side that divides exactly.
  const count = (/** @type {number} */ side) => Math.max(4, Math.ceil(side / cell - 1e-6))
  return { cols: count(width), rows: count(height), cell, width, height }
}

/**
 * From grid indices to page units: samples are taken at their centres.
 * @type {(points: Point[], grid: Grid) => Point[]}
 */
const toPage = (points, { cell }) => points.map(([x, y]) => [(x + 0.5) * cell, (y + 0.5) * cell])

/**
 * @param {ArrayLike<number>} values
 * @param {Grid} grid
 * @returns {(x: number, y: number) => number} Bilinear depth, everything in page units.
 */
const makeSampler = (values, { cols, rows, cell }) => {
  /** @type {(v: number, count: number) => number} */
  const clampTo = (v, count) => Math.min(count - 1.001, Math.max(0, v / cell - 0.5))
  return (x, y) => {
    const gx = clampTo(x, cols)
    const gy = clampTo(y, rows)
    const ix = Math.floor(gx)
    const iy = Math.floor(gy)
    const fx = gx - ix
    const fy = gy - iy
    const i = iy * cols + ix
    const top = values[i] * (1 - fx) + values[i + 1] * fx
    const bottom = values[i + cols] * (1 - fx) + values[i + cols + 1] * fx
    return (top * (1 - fy) + bottom * fy) * cell
  }
}

export { makeGrid, makeSampler, toPage }
