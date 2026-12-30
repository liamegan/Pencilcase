import { hatch } from "@liamegan1/cutout"
import { draw } from "@liamegan1/easel"
import { addMenu, addSlider } from "./controls.js"
import { star } from "./shape.js"

const page = { width: 160, height: 100 }
// The second loop is a hole, as it's inside the first.
const shape = [star(80, 53, 46), star(80, 53, 18)]

export default (svg, controls) => {
  const options = { spacing: 2, angle: 0.6, connect: false }

  const redraw = () => {
    draw(svg, [{ lines: hatch(shape, options), stroke: "var(--line)", strokeWidth: 0.4 }], page)
  }
  addSlider(controls, "Spacing", { min: 0.8, max: 6, step: 0.1, value: 2 }, (spacing) => {
    options.spacing = spacing
    redraw()
  })
  addSlider(controls, "Angle", { min: 0, max: 3.1, step: 0.05, value: 0.6 }, (angle) => {
    options.angle = angle
    redraw()
  })
  addMenu(controls, "Connect", ["no", "yes"], (choice) => {
    options.connect = choice === "yes"
    redraw()
  })
  redraw()
}
