import { checkNumber, checkPositive } from "@liamegan1/shared"

/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {import("./index.js").Placement} Placement
 */

// Scanlines per sample. Along each one, coverage is exact.
const SCANLINES = 16

/** @type {WeakMap<Shape, (grid: Grid) => Float32Array>} */
const covers = new WeakMap()

/** @type {(cover: (grid: Grid) => Float32Array) => Shape} */
const makeShape = (cover) => {
  const shape = /** @type {Shape} */ (Object.freeze({ isShape: true }))
  covers.set(shape, cover)
  return shape
}

/**
 * How much of each sample a shape covers, 0..1.
 * @type {(name: string, shape: Shape, grid: Grid) => Float32Array}
 */
const coverageOf = (name, shape, grid) => {
  const cover = covers.get(shape)
  if (!cover)
    throw new TypeError(
      `${name} must come from fromPolygons, fromImageData or fromCoverage.`
    )
  return cover(grid)
}

/** @type {(polygons: unknown) => void} */
const checkPolygons = (polygons) => {
  const isPoint = (/** @type {any} */ p) =>
    Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])
  if (!Array.isArray(polygons)) throw new TypeError("polygons must be a list of polygons.")
  if (isPoint(polygons[0]))
    throw new TypeError("polygons must be a list of polygons. Put a single one in a list: [points].")
  polygons.forEach((points, i) => {
    if (!Array.isArray(points) || !points.every(isPoint))
      throw new TypeError(`polygons[${i}] must be a list of [x, y] points.`)
  })
}

/**
 * A shape from its outlines. Where polygons overlap they cut holes in each other, as
 * with SVG's `fill-rule="evenodd"`, so an outline followed by its holes works as is.
 * Anything past the page's edge is cut off.
 * @param {Array<Array<[number, number]>>} polygons Lists of points, in page units. The
 *   first point needn't be repeated at the end.
 * @returns {Shape}
 */
const fromPolygons = (polygons) => {
  checkPolygons(polygons)
  const outlines = polygons.map((points) => points.map(([x, y]) => [x, y]))
  return makeShape(({ cols, rows, cell }) => {
    const coverage = new Float32Array(cols * rows)
    /** @type {number[][]} */
    const crossings = Array.from({ length: rows * SCANLINES }, () => [])
    const gap = cell / SCANLINES
    for (const points of outlines) {
      points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length]
        const [x0, y0, x1, y1] = ay < by ? [ax, ay, bx, by] : [bx, by, ax, ay]
        const first = Math.max(0, Math.ceil(y0 / gap - 0.5))
        for (let s = first; s < crossings.length; s++) {
          const y = (s + 0.5) * gap
          if (y >= y1) break
          crossings[s].push((x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)) / cell)
        }
      })
    }
    crossings.forEach((xs, s) => {
      const row = Math.floor(s / SCANLINES) * cols
      xs.sort((a, b) => a - b)
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const from = Math.max(0, xs[k])
        const to = Math.min(cols, xs[k + 1])
        for (let x = Math.floor(from); x < to; x++) {
          coverage[row + x] += (Math.min(to, x + 1) - Math.max(from, x)) / SCANLINES
        }
      }
    })
    return coverage
  })
}

/**
 * Spreads a picture's values over the grid: averaged where it's finer than the grid,
 * and interpolated where it's coarser.
 * @type {(data: ArrayLike<number>, w: number, h: number, placement: Placement, grid: Grid) => Float32Array}
 */
const resample = (data, w, h, placement, grid) => {
  const { cols, rows, cell } = grid
  const { x = 0, y = 0, width = grid.width, height = grid.height } = placement
  /** @type {(count: number, start: number, size: number, pixels: number) => Array<Array<[number, number]>>} */
  const weights = (count, start, size, pixels) => {
    const step = (cell / size) * pixels
    return Array.from({ length: count }, (_, i) => {
      const from = ((i * cell - start) / size) * pixels
      /** @type {Array<[number, number]>} */
      const list = []
      if (step < 1) {
        const at = from + step / 2 - 0.5
        const p = Math.floor(at)
        list.push([p, p + 1 - at], [p + 1, at - p])
      } else {
        for (let p = Math.floor(from); p < from + step; p++) {
          list.push([p, (Math.min(from + step, p + 1) - Math.max(from, p)) / step])
        }
      }
      return list.filter(([p, share]) => p >= 0 && p < pixels && share > 1e-9)
    })
  }
  const across = weights(cols, x, width, w)
  const down = weights(rows, y, height, h)
  const out = new Float32Array(cols * rows)
  down.forEach((ys, r) => {
    across.forEach((xs, c) => {
      let sum = 0
      for (const [py, wy] of ys) for (const [px, wx] of xs) sum += data[py * w + px] * wx * wy
      out[r * cols + c] = sum
    })
  })
  return out
}

/** @type {(name: string, value: any, channels: number) => void} */
const checkPicture = (name, value, channels) => {
  const { width, height, data } = value ?? {}
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1)
    throw new TypeError(`${name} must have a width and height in whole pixels.`)
  if (data?.length !== width * height * channels)
    throw new RangeError(
      `${name}.data must hold ${width * height * channels} values, not ${data?.length ?? "none"}.`
    )
}

/** @type {(placement: Placement) => void} */
const checkPlacement = ({ x, y, width, height }) => {
  if (x !== undefined) checkNumber("x", x)
  if (y !== undefined) checkNumber("y", y)
  if (width !== undefined) checkPositive("width", width)
  if (height !== undefined) checkPositive("height", height)
}

/**
 * A shape from how much of each pixel it covers. Soft, antialiased edges give smoother
 * lines than hard ones. It's copied, so changing `data` later has no effect.
 * @param {{data: ArrayLike<number>, width: number, height: number}} coverage A value per
 *   pixel, from 0 (outside) to 1 (inside), row by row.
 * @param {Placement} [placement] Where it goes. It fills the page by default.
 * @returns {Shape}
 */
const fromCoverage = (coverage, placement = {}) => {
  checkPicture("coverage", coverage, 1)
  checkPlacement(placement)
  const { width, height } = coverage
  const data = Float32Array.from(coverage.data)
  return makeShape((grid) => resample(data, width, height, placement, grid))
}

/**
 * A shape from a picture, such as a canvas's `getImageData()`. This is the way in for
 * text, photos and SVG files: draw them on a canvas first. By default the shape is
 * wherever the picture is opaque.
 * @param {{data: ArrayLike<number>, width: number, height: number}} image Four values per
 *   pixel, 0 to 255: red, green, blue and alpha.
 * @param {Placement & {inside?: (r: number, g: number, b: number, a: number) => number}} [options]
 *   Where it goes, and `inside` to decide how much each pixel counts, from 0 to 1. For
 *   dark ink on white paper, use `(r, g, b) => 1 - (r + g + b) / 765`.
 * @returns {Shape}
 */
const fromImageData = (image, options = {}) => {
  checkPicture("image", image, 4)
  const { inside = (_r, _g, _b, a) => a / 255, ...placement } = options
  const { data, width, height } = image
  const coverage = new Float32Array(width * height)
  for (let i = 0; i < coverage.length; i++) {
    const p = i * 4
    coverage[i] = Math.min(1, Math.max(0, inside(data[p], data[p + 1], data[p + 2], data[p + 3])))
  }
  return fromCoverage({ data: coverage, width, height }, placement)
}

export { coverageOf, fromCoverage, fromImageData, fromPolygons }
