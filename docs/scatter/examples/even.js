import { draw } from "@liamegan1/easel"
import { scatter } from "@liamegan1/scatter"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const box = [[5, 5], [155, 5], [155, 95], [5, 95]]

export default (svg, controls) => {
  const options = { spacing: 5, seed: 1 }
  const redraw = () => {
    const points = scatter([box], options)
    draw(svg, [{ lines: points.map((p) => [p, p]), stroke: "var(--line)", strokeWidth: 1.2 }], page)
  }
  const change = (name) => (value) => {
    options[name] = value
    redraw()
  }
  addSlider(controls, "Spacing", { min: 2, max: 20, step: 0.5, value: options.spacing }, change("spacing"))
  addSlider(controls, "Seed", { min: 1, max: 20, step: 1, value: options.seed }, change("seed"))
  redraw()
}
