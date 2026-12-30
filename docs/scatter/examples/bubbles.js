import { draw } from "@liamegan1/easel"
import { pack } from "@liamegan1/scatter"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const blob = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2
  const r = 38 + 6 * Math.sin(a * 3)
  return [80 + r * 1.6 * Math.cos(a), 50 + r * Math.sin(a)]
})

export default (svg, controls) => {
  const options = { min: 0.8, max: 14, gap: 0.5, seed: 1 }
  const redraw = () =>
    draw(svg, [{ lines: pack([blob], options), stroke: "var(--line)", strokeWidth: 0.4 }], page)
  const change = (name) => (value) => {
    options[name] = value
    redraw()
  }
  addSlider(controls, "Smallest", { min: 0.7, max: 4, step: 0.1, value: options.min }, change("min"))
  addSlider(controls, "Largest", { min: 4, max: 30, step: 1, value: options.max }, change("max"))
  addSlider(controls, "Gap", { min: 0, max: 3, step: 0.1, value: options.gap }, change("gap"))
  addSlider(controls, "Seed", { min: 1, max: 20, step: 1, value: options.seed }, change("seed"))
  redraw()
}
