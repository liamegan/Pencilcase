import { draw } from "@liamegan1/easel"
import { curl, flow, noise } from "@liamegan1/flowlines"
import { addMenu, addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const shape = [[[5, 5], [155, 5], [155, 95], [5, 95]]]
const field = curl(noise({ seed: 12, scale: 90 }))

// Close together on the left, and further apart on the right.
const spacing = (x) => 1.2 + (x / page.width) * 4

export default (svg, controls) => {
  const options = { maxLength: Infinity, closest: 0.5 }
  const redraw = () => {
    const lines = flow(field, { shape, spacing, ...options })
    draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.4 }], page)
  }
  addMenu(controls, "Lines", ["whole", "dashes"], (value) => {
    options.maxLength = value === "dashes" ? 12 : Infinity
    redraw()
  })
  addSlider(controls, "Closest", { min: 0.2, max: 1, step: 0.05, value: options.closest }, (value) => {
    options.closest = value
    redraw()
  })
  redraw()
}
