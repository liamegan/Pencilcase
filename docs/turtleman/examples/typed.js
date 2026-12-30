import { draw } from "@liamegan1/easel"
import { Turtleman } from "turtleman"

const page = { width: 160, height: 100 }
const start = `penup
goto 50 75
pendown
forward 60
left 120
forward 60
left 120
forward 60`

export default (svg, controls) => {
  const turtle = new Turtleman({
    ...page,
    angleType: "degrees",
    strokeColour: "var(--line)",
    strokeWidth: 0.8,
  })
  const label = document.createElement("label")
  const text = document.createElement("textarea")
  Object.assign(text, { rows: 9, cols: 24, spellcheck: false, value: start })
  const redraw = () => {
    turtle.drawCommands(text.value)
    draw(svg, turtle.layers, page)
  }
  text.addEventListener("input", redraw)
  label.append("Commands", text)
  controls.append(label)
  redraw()
}
