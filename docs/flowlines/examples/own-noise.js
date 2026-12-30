import { draw } from "@liamegan1/easel"
import { curl, flow } from "@liamegan1/flowlines"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const shape = [[[5, 5], [155, 5], [155, 95], [5, 95]]]

/** A number from 0 to 1 for a whole x and y, that's always the same. */
const random = (x, y, seed) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const mix = (a, b, t) => a + (b - a) * t
// Flat at both ends, so that one square runs smoothly into the next.
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)

/** Value noise: a random height at each corner of a grid, blended in between. */
const valueNoise = ({ scale, seed }) => (x, y) => {
  const [u, v] = [x / scale, y / scale]
  const [col, row] = [Math.floor(u), Math.floor(v)]
  const [across, down] = [ease(u - col), ease(v - row)]
  const top = mix(random(col, row, seed), random(col + 1, row, seed), across)
  const bottom = mix(random(col, row + 1, seed), random(col + 1, row + 1, seed), across)
  return mix(top, bottom, down) * 2 - 1
}

export default (svg, controls) => {
  const redraw = (seed) => {
    const field = curl(valueNoise({ scale: 30, seed }))
    draw(svg, [{ lines: flow(field, { shape, spacing: 2 }), stroke: "var(--line)", strokeWidth: 0.35 }], page)
  }
  addSlider(controls, "Seed", { min: 1, max: 40, step: 1, value: 3 }, redraw)
  redraw(3)
}
