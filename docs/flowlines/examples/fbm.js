import { draw } from "@liamegan1/easel"
import { curl, flow, noise } from "@liamegan1/flowlines"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const shape = [[[5, 5], [155, 5], [155, 95], [5, 95]]]

/** Adds up layers of noise, each one finer and fainter than the last. */
const fbm = ({ scale, seed = 1, octaves = 4, lacunarity = 2, gain = 0.5 }) => {
  const layers = Array.from({ length: octaves }, (_, i) => ({
    // A seed each, or the layers would line up with each other.
    height: noise({ scale: scale / lacunarity ** i, seed: seed + i, octaves: 1 }),
    strength: gain ** i,
  }))
  const total = layers.reduce((sum, { strength }) => sum + strength, 0)
  return (x, y) => layers.reduce((sum, { height, strength }) => sum + height(x, y) * strength, 0) / total
}

export default (svg, controls) => {
  const options = { scale: 90, seed: 5, octaves: 4, lacunarity: 2, gain: 0.4 }
  const redraw = () => {
    const lines = flow(curl(fbm(options)), { shape, spacing: 2 })
    draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.35 }], page)
  }
  const change = (name) => (value) => {
    options[name] = value
    redraw()
  }
  addSlider(controls, "Octaves", { min: 1, max: 6, step: 1, value: options.octaves }, change("octaves"))
  addSlider(controls, "Gain", { min: 0.1, max: 0.7, step: 0.05, value: options.gain }, change("gain"))
  addSlider(controls, "Lacunarity", { min: 1.5, max: 3, step: 0.1, value: options.lacunarity }, change("lacunarity"))
  redraw()
}
