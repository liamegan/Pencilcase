import { segmentDistanceSq } from "@liamegan1/shared"
import { segmentsAt } from "./contour.js"

/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./contour.js").Segments} Segments
 * @typedef {Object} Field Signed distance to a shape's outline.
 * @property {Float32Array} values In samples, positive inside.
 * @property {number} max The deepest one, or 0 for an empty shape.
 * @property {Int32Array} nearest Index in `segments` of the closest piece of outline.
 * @property {Segments} segments The outline.
 */

const NEIGHBOURS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]

/**
 * One line of the Felzenszwalb-Huttenlocher transform: the lower envelope of a parabola
 * per cell. Cells sit half a sample past the sample with the same index.
 * @type {(f: Float64Array, m: number, n: number, hull: Int32Array, bounds: Float64Array, out: Int32Array) => void}
 */
const nearestOnLine = (f, m, n, hull, bounds, out) => {
  let k = -1
  for (let q = 0; q < m; q++) {
    if (f[q] === Infinity) continue
    let s = -Infinity
    while (k >= 0) {
      const p = hull[k]
      s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p))
      if (s > bounds[k]) break
      k--
    }
    if (k < 0) s = -Infinity
    k++
    hull[k] = q
    bounds[k] = s
  }
  if (k < 0) {
    out.fill(-1)
    return
  }
  let j = 0
  for (let x = 0; x < n; x++) {
    while (j < k && bounds[j + 1] < x - 0.5) j++
    out[x] = hull[j]
  }
}

/**
 * For every sample, the index of the nearest cell that the outline passes through.
 * @type {(seeded: Int32Array, grid: Grid) => Int32Array}
 */
const nearestCells = (seeded, { cols, rows }) => {
  const across = cols - 1
  const down = rows - 1
  const longest = Math.max(across, down)
  const f = new Float64Array(longest)
  const hull = new Int32Array(longest)
  const bounds = new Float64Array(longest)
  const column = new Int32Array(rows)
  const row = new Int32Array(cols)
  const found = new Int32Array(rows * across)
  const cells = new Int32Array(rows * cols)

  for (let cx = 0; cx < across; cx++) {
    for (let cy = 0; cy < down; cy++) f[cy] = seeded[cy * across + cx] >= 0 ? 0 : Infinity
    nearestOnLine(f, down, rows, hull, bounds, column)
    for (let y = 0; y < rows; y++) found[y * across + cx] = column[y]
  }
  for (let y = 0; y < rows; y++) {
    for (let cx = 0; cx < across; cx++) {
      const cy = found[y * across + cx]
      f[cx] = cy < 0 ? Infinity : (cy + 0.5 - y) ** 2
    }
    nearestOnLine(f, across, cols, hull, bounds, row)
    for (let x = 0; x < cols; x++) {
      cells[y * cols + x] = found[y * across + row[x]] * across + row[x]
    }
  }
  return cells
}

/**
 * The nearest piece of outline to every sample, and the squared distance to it.
 * @param {{coords: number[], cells: number[]}} segments At least one, in cell order.
 * @param {Grid} grid
 * @returns {{nearest: Int32Array, best: Float64Array}}
 */
const nearestSegments = ({ coords, cells }, grid) => {
  const { cols, rows } = grid
  const first = new Int32Array((cols - 1) * (rows - 1)).fill(-1)
  for (let s = cells.length - 1; s >= 0; s--) first[cells[s]] = s
  /** @type {(s: number, x: number, y: number) => number} */
  const distanceSq = (s, x, y) =>
    segmentDistanceSq(x, y, coords[s * 4], coords[s * 4 + 1], coords[s * 4 + 2], coords[s * 4 + 3])

  const nearest = nearestCells(first, grid)
  const best = new Float64Array(cols * rows)
  for (let i = 0; i < nearest.length; i++) {
    const x = i % cols
    const y = (i - x) / cols
    let s = first[nearest[i]]
    let d = distanceSq(s, x, y)
    if (cells[s + 1] === cells[s]) {
      const other = distanceSq(s + 1, x, y)
      if (other < d) [s, d] = [s + 1, other]
    }
    nearest[i] = s
    best[i] = d
  }

  // The nearest cell needn't hold the nearest segment, so try the neighbours' answers
  // too. This is a jump flood's last step, and in place it spreads along the sweep.
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < best.length; k++) {
      const i = pass ? best.length - 1 - k : k
      const x = i % cols
      const y = (i - x) / cols
      for (const [dx, dy] of NEIGHBOURS) {
        if (x + dx < 0 || y + dy < 0 || x + dx >= cols || y + dy >= rows) continue
        const s = nearest[i + dy * cols + dx]
        if (s === nearest[i]) continue
        const d = distanceSq(s, x, y)
        if (d < best[i]) {
          best[i] = d
          nearest[i] = s
        }
      }
    }
  }
  return { nearest, best }
}

/**
 * Signed distance to a shape's outline, measured to its exact edge rather than to
 * sample centres so that contours of it don't stair-step.
 * @param {Float32Array} coverage Antialiased coverage, 0..1, empty at the border.
 * @param {Grid} grid
 * @returns {Field}
 */
const distanceField = (coverage, grid) => {
  const values = new Float32Array(coverage.length).fill(-Infinity)
  const segments = segmentsAt(coverage, grid, 0.5)
  if (!segments.cells.length) return { values, max: 0, nearest: new Int32Array(0), segments }

  const { nearest, best } = nearestSegments(segments, grid)
  let max = 0
  for (let i = 0; i < best.length; i++) {
    const d = Math.sqrt(best[i])
    values[i] = coverage[i] > 0.5 ? d : -d
    if (values[i] > max) max = values[i]
  }
  return { values, max, nearest, segments }
}

export { distanceField, nearestSegments }
