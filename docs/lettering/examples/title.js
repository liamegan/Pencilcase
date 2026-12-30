import { write } from "@liamegan1/lettering"
import { addSlider, addText } from "./controls.js"
import { pathOf } from "./path.js"

const page = { width: 160, height: 100 }

export default (svg, controls) => {
  let text = "Rings & Rivers"
  // Anything can be typed here, so leave a gap for what the font doesn't have.
  const options = { size: 18, x: 80, y: 56, align: "center", maxWidth: 150, missing: "skip" }
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)

  const draw = () => {
    const { lines } = write(text, options)
    svg.innerHTML = `<path d="${lines.map(pathOf).join("")}" stroke="var(--line)" stroke-width="0.5" />`
  }
  addText(controls, "Text", text, (value) => {
    text = value
    draw()
  })
  addSlider(controls, "Size", { min: 5, max: 40, step: 1, value: options.size }, (size) => {
    options.size = size
    draw()
  })
  draw()
}
