import { draw } from "@liamegan1/easel"
import { distance, flow, noise, slope } from "@liamegan1/flowlines"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const outline = [[2, 2], [158, 2], [158, 98], [2, 98]]
const blob = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2
  const r = 24 + 5 * Math.sin(a * 3) + 3 * Math.cos(a * 5)
  return [80 + r * 1.4 * Math.cos(a), 50 + r * Math.sin(a)]
})

const edge = distance([blob])
const gusts = noise({ seed: 4, scale: 40 })
const tufts = noise({ seed: 9, scale: 14 })

export default (svg, controls) => {
  const options = { length: 12, wind: 15 }
  const redraw = () => {
    const field = slope((x, y) => edge(x, y) + options.wind * gusts(x, y))
    // Fur ends where there's no spacing, which is further out in some places than others.
    const spacing = (x, y) => (edge(x, y) < options.length * (1 + 0.6 * tufts(x, y)) ? 1.2 : Infinity)
    const lines = flow(field, { shape: [outline, blob], spacing })
    draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.35 }], page)
  }
  const change = (name) => (value) => {
    options[name] = value
    redraw()
  }
  addSlider(controls, "Length", { min: 3, max: 25, step: 1, value: options.length }, change("length"))
  addSlider(controls, "Wind", { min: 0, max: 40, step: 1, value: options.wind }, change("wind"))
  redraw()
}
