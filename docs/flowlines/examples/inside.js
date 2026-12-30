import { draw } from "@liamegan1/easel"
import { curl, distance, flow, slope } from "@liamegan1/flowlines"
import { addMenu } from "./controls.js"

const page = { width: 160, height: 100 }
const star = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 - Math.PI / 2
  const r = i % 2 ? 24 : 46
  return [80 + r * 1.3 * Math.cos(a), 53 + r * Math.sin(a)]
})
const edge = distance([star])

export default (svg, controls) => {
  const redraw = (direction) => {
    const field = direction === "from the edge" ? slope(edge) : curl(edge)
    const lines = flow(field, { shape: [star], spacing: 1.6 })
    const layers = [
      { lines, stroke: "var(--line)", strokeWidth: 0.35 },
      { lines: [{ points: star, closed: true }], stroke: "var(--accent)", strokeWidth: 0.6 },
    ]
    draw(svg, layers, page)
  }
  addMenu(controls, "Lines run", ["from the edge", "along the edge"], redraw)
  redraw("from the edge")
}
