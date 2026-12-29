import { plan } from "@liamegan1/penup"
import { addCheckbox, drawTravel } from "./draw.js"
import { hexagons } from "./hexagons.js"

const page = { width: 160, height: 100, margin: 6 }
const layers = [{ lines: hexagons(160, 100, 11) }]

const tidied = plan(layers, page)
const untidied = plan(layers, { ...page, simplify: false, dedupe: false, join: false, order: false })

export default (svg, controls) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  const output = document.createElement("output")

  const draw = (plot) => {
    const { lines, seconds } = plot.stats()
    drawTravel(svg, plot.layers[0].lines)
    output.textContent = `${lines} lines, about ${Math.round(seconds)} seconds`
  }
  addCheckbox(controls, "Tidied", (on) => draw(on ? tidied : untidied))
  controls.append(output)
  draw(tidied)
}
