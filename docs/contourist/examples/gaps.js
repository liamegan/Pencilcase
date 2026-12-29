import { createTracer, fromPolygons, pens } from "contourist"
import { blob } from "./blob.js"
import { addMenu, addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const shape = fromPolygons([blob(80, 50, 46)])
const tracer = createTracer()

const rules = {
  ...pens,
  // Your own rule: dashes that get shorter as the lines step inward.
  dashes: ({ along, size, gaps }) => (along / size) % 1 > gaps,
}

export default (svg, controls) => {
  const gaps = { pen: rules.drift, start: 0, end: 0.7, size: 6 }
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)

  const draw = () => {
    const { lines } = tracer.trace(shape, { ...page, spacing: 2, gaps })
    svg.innerHTML = lines
      .map((line) => `<path d="${line.path()}" stroke="var(--line)" stroke-width="0.4" />`)
      .join("")
  }
  addMenu(controls, "Pen", Object.keys(rules), (name) => {
    gaps.pen = rules[name]
    draw()
  })
  addSlider(controls, "Gaps", { min: 0, max: 1, step: 0.05, value: 0.7 }, (end) => {
    gaps.end = end
    draw()
  })
  draw()
}
