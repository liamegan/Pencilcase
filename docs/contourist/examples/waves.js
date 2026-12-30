import { createTracer, fromPolygons } from "contourist"
import { blob } from "./blob.js"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const shape = fromPolygons([blob(80, 50, 40)])
const tracer = createTracer()

export default (svg, controls) => {
  const from = { facing: 0, spread: 1, stopAtWalls: false }
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)

  const draw = () => {
    const { lines } = tracer.trace(shape, { ...page, spacing: 2.5, from, outside: { spacing: 5 } })
    svg.innerHTML = lines
      .map((line) => {
        const colour = line.side === "inside" ? "var(--accent)" : "var(--line)"
        return `<path d="${line.path()}" stroke="${colour}" stroke-width="0.4" />`
      })
      .join("")
  }
  addSlider(controls, "Facing", { min: -3.1, max: 3.1, step: 0.1, value: 0 }, (facing) => {
    from.facing = facing
    draw()
  })
  addSlider(controls, "Spread", { min: 0.1, max: 3.1, step: 0.1, value: 1 }, (spread) => {
    from.spread = spread
    draw()
  })
  draw()
}
