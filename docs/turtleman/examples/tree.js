import { draw } from "@liamegan1/easel"
import { Turtleman } from "turtleman"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }

const branch = (turtle, length, spread) => {
  if (length < 1.5) return
  const { position, heading } = turtle
  turtle.forward(length)
  turtle.left(spread)
  branch(turtle, length * 0.76, spread)
  turtle.right(spread * 2.3)
  branch(turtle, length * 0.68, spread)
  // Go back to where this branch began, without drawing.
  turtle.jumpto(...position)
  turtle.setheading(heading)
}

export default (svg, controls) => {
  const redraw = (spread) => {
    const turtle = new Turtleman({
      ...page,
      startPosition: [80, 97],
      heading: -Math.PI / 2,
      strokeColour: "var(--line)",
      strokeWidth: 0.35,
    })
    branch(turtle, 23, spread)
    draw(svg, turtle.layers, page)
  }
  addSlider(controls, "Spread", { min: 0.1, max: 1.2, step: 0.02, value: 0.36 }, redraw)
  redraw(0.36)
}
