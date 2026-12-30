import { draw } from "@liamegan1/easel"
import { curl, flow, noise } from "@liamegan1/flowlines"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const shape = [[[5, 5], [155, 5], [155, 95], [5, 95]]]

export default (svg, controls) => {
  const options = { seed: 7, scale: 60, spacing: 2 }
  const redraw = () => {
    const field = curl(noise({ seed: options.seed, scale: options.scale }))
    const lines = flow(field, { shape, spacing: options.spacing })
    draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.35 }], page)
  }
  const change = (name) => (value) => {
    options[name] = value
    redraw()
  }
  addSlider(controls, "Seed", { min: 1, max: 40, step: 1, value: options.seed }, change("seed"))
  addSlider(controls, "Scale", { min: 20, max: 150, step: 5, value: options.scale }, change("scale"))
  addSlider(controls, "Spacing", { min: 1.2, max: 6, step: 0.2, value: options.spacing }, change("spacing"))
  redraw()
}
