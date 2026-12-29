import { createTracer, fromPolygons } from "contourist"
import { blob } from "./blob.js"
import { addMenu, addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const shape = fromPolygons([blob(80, 50, 46)])
const tracer = createTracer()

export default (svg, controls) => {
  const options = { ...page, draw: "spiral", spacing: 4 }
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)

  const draw = () => {
    const { lines } = tracer.trace(shape, options)
    svg.innerHTML = lines
      .map((line) => `<path d="${line.path()}" stroke="var(--line)" stroke-width="0.4" />`)
      .join("")
  }
  addMenu(controls, "Draw", ["spiral", "rings", "hatching", "skeleton", "outline"], (kind) => {
    options.draw = kind
    draw()
  })
  addSlider(controls, "Spacing", { min: 2, max: 12, step: 0.5, value: 4 }, (spacing) => {
    options.spacing = spacing
    draw()
  })
  draw()
}
