/**
 * Integer hash of a lattice point, 0..1.
 * @type {(x: number, y: number, seed: number) => number}
 */
const hash = (x, y, seed) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245)
  h = Math.imul(h ^ (h >>> 16), 2246822519)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

/** @type {(t: number) => number} */
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)

/** @type {(ix: number, iy: number, dx: number, dy: number, seed: number) => number} */
const corner = (ix, iy, dx, dy, seed) => {
  const a = hash(ix, iy, seed) * Math.PI * 2
  return Math.cos(a) * dx + Math.sin(a) * dy
}

/**
 * 2D gradient noise, -1..1.
 * @type {(x: number, y: number, seed: number) => number}
 */
const noise = (x, y, seed) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const u = fade(fx)
  const top = corner(ix, iy, fx, fy, seed) * (1 - u) + corner(ix + 1, iy, fx - 1, fy, seed) * u
  const bottom =
    corner(ix, iy + 1, fx, fy - 1, seed) * (1 - u) +
    corner(ix + 1, iy + 1, fx - 1, fy - 1, seed) * u
  const v = fade(fy)
  // Raw gradient noise peaks at √½.
  return (top * (1 - v) + bottom * v) * Math.SQRT2
}

export { hash, noise }
