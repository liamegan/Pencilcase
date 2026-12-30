import { draw } from "@liamegan1/easel"
import { Turtleman } from "turtleman"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }

export default (svg, controls) => {
  const options = { angle: 1.61, growth: 0.7 }
  const redraw = () => {
    const turtle = new Turtleman({ ...page, strokeColour: "var(--line)", strokeWidth: 0.4 })
    for (let length = 0; length < 110; length += options.growth) {
      turtle.forward(length)
      turtle.right(options.angle)
    }
    draw(svg, turtle.layers, page)
  }
  const change = (name) => (value) => {
    options[name] = value
    redraw()
  }
  addSlider(controls, "Angle", { min: 0.5, max: 3.1, step: 0.01, value: options.angle }, change("angle"))
  addSlider(controls, "Growth", { min: 0.4, max: 3, step: 0.1, value: options.growth }, change("growth"))
  redraw()
}
