import { inset } from "@liamegan1/cutout"
import { draw } from "@liamegan1/easel"
import { addSlider } from "./controls.js"
import { star } from "./shape.js"

const page = { width: 160, height: 100 }
const shape = [star(80, 53, 38), star(80, 53, 10)]

export default (svg, controls) => {
  const redraw = (distance) => {
    const asLines = (loops) => loops.map((points) => ({ points, closed: true }))
    draw(
      svg,
      [
        { lines: asLines(shape), stroke: "var(--line)", strokeWidth: 0.3 },
        { lines: asLines(inset(shape, distance)), stroke: "var(--accent)", strokeWidth: 0.6 },
      ],
      page
    )
  }
  addSlider(controls, "Distance", { min: -8, max: 8, step: 0.1, value: 2 }, redraw)
  redraw(2)
}
