import { draw } from "@liamegan1/easel"
import { fromPolygons, trace } from "contourist"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const blob = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2
  const r = 36 + 8 * Math.sin(a * 5)
  return [80 + r * 1.5 * Math.cos(a), 50 + r * Math.sin(a)]
})
const { lines } = trace(fromPolygons([blob]), { ...page, spacing: 2 })

export default (svg, controls) => {
  const redraw = (widest) => {
    // Each line is one of Contourist's, so it still has its depth.
    const attributes = ({ depth }) => ({
      "stroke-width": 0.2 + (widest - 0.2) * depth,
      stroke: depth > 0.5 ? "var(--accent)" : "var(--line)",
    })
    draw(svg, [{ lines, attributes }], page)
  }
  addSlider(controls, "Widest line", { min: 0.2, max: 2, step: 0.1, value: 1.2 }, redraw)
  redraw(1.2)
}
