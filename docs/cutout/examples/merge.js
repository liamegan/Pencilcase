import { hatch, merge } from "@liamegan1/cutout"
import { draw } from "@liamegan1/easel"
import { combine, hexagonal, polar } from "svgriddle"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const grid = combine([hexagonal({ side: 9 }), polar({ spokes: 10, spacing: 14 })], { ...page, margin: 4 })

export default (svg, controls) => {
  const redraw = (reach) => {
    const cells = grid.cells.filter(({ id, point: [x, y] }) => Math.hypot(x - 80, y - 50) < reach && id % 7)
    const shape = merge(cells.map((cell) => cell.polygons()))
    draw(
      svg,
      [
        { lines: grid.strokeLines(), stroke: "var(--line)", strokeWidth: 0.2, attributes: { opacity: 0.4 } },
        { lines: hatch(shape, { spacing: 1.5, angle: 0.6 }), stroke: "var(--accent)", strokeWidth: 0.3 },
        { lines: shape.map((points) => ({ points, closed: true })), stroke: "var(--line)", strokeWidth: 0.7 },
      ],
      page
    )
  }
  addSlider(controls, "Reach", { min: 10, max: 80, step: 1, value: 40 }, redraw)
  redraw(40)
}
