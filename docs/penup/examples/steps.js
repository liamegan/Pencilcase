import { plan } from "@liamegan1/penup"
import { addCheckbox, drawTravel } from "./draw.js"
import { hexagons } from "./hexagons.js"

const page = { width: 160, height: 100, margin: 6 }
const layers = [{ lines: hexagons(160, 100, 11) }]

export default (svg, controls) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  const output = document.createElement("output")
  // `undefined` leaves a step at its default, and `false` turns it off.
  const steps = {}

  const draw = () => {
    const plot = plan(layers, { ...page, ...steps })
    const { lines, points, seconds } = plot.stats()
    drawTravel(svg, plot.layers[0].lines)
    output.textContent = `${lines} lines, ${points} points, about ${Math.round(seconds)} seconds`
  }
  for (const step of ["margin", "simplify", "dedupe", "join", "order"]) {
    addCheckbox(controls, step, (on) => {
      steps[step] = on ? (step === "margin" ? page.margin : undefined) : false
      draw()
    })
  }
  controls.append(output)
  draw()
}
