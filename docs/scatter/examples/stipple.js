import { draw } from "@liamegan1/easel"
import { scatter } from "@liamegan1/scatter"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const moon = Array.from({ length: 120 }, (_, i) => {
  const a = (i / 120) * Math.PI * 2
  return [80 + 44 * Math.cos(a), 50 + 44 * Math.sin(a)]
})

export default (svg, controls) => {
  const redraw = (contrast) => {
    // Close together at the bottom right, and further apart towards the light.
    const spacing = (x, y) => 1 + (contrast * Math.hypot(x - 112, y - 82)) / 90
    const points = scatter([moon], { spacing })
    // A line that ends where it starts draws a dot.
    draw(svg, [{ lines: points.map((p) => [p, p]), stroke: "var(--line)", strokeWidth: 0.7 }], page)
  }
  addSlider(controls, "Contrast", { min: 0.5, max: 8, step: 0.5, value: 4 }, redraw)
  redraw(4)
}
