import { hatch } from "@liamegan1/cutout"
import { draw } from "@liamegan1/easel"
import { Turtleman } from "turtleman"

const page = { width: 160, height: 100 }

export default (svg) => {
  const turtle = new Turtleman({ ...page, strokeColour: "var(--accent)", strokeWidth: 0.7 })
  // A star with nine points, twice.
  for (const x of [15, 90]) {
    turtle.jumpto(x, 45)
    turtle.setheading(0)
    for (let i = 0; i < 9; i++) {
      turtle.forward(56)
      turtle.right((Math.PI * 8) / 9)
    }
  }
  const [left, right] = turtle.lines
  turtle.strokeColour = "var(--line)"
  turtle.strokeWidth = 0.35
  turtle.addLineGroups(hatch([left], { spacing: 1.4, angle: Math.PI / 4 }))
  turtle.addLineGroups(hatch([right], { spacing: 1.4, angle: -Math.PI / 4 }))
  draw(svg, turtle.layers, page)
}
