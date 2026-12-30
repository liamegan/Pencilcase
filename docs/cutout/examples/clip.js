import { clip } from "@liamegan1/cutout"
import { draw } from "@liamegan1/easel"
import { addMenu } from "./controls.js"
import { star } from "./shape.js"

const page = { width: 160, height: 100 }
const shape = [star(80, 53, 46)]

const waves = Array.from({ length: 48 }, (_, row) =>
  Array.from({ length: 161 }, (_, x) => [x, row * 2 + 3 + 1.5 * Math.sin(x / 6 + row / 4)])
)

export default (svg, controls) => {
  const redraw = (keep) => {
    const lines = clip(waves, shape, { keep })
    draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.4 }], page)
  }
  addMenu(controls, "Keep", ["inside", "outside"], redraw)
  redraw("inside")
}
