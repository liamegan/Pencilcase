import { write } from "@liamegan1/lettering"
import { addMenu, addSlider } from "./controls.js"
import { pathOf } from "./path.js"

const page = { width: 160, height: 100 }
const text = "The quick brown fox jumps over the lazy dog, then has a long rest by the river."
const anchors = { start: 10, center: 80, end: 150 }

export default (svg, controls) => {
  const options = { size: 9, x: 10, y: 14, align: "start", maxWidth: 100 }
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)

  const draw = () => {
    const { lines } = write(text, options)
    svg.innerHTML = `<path d="${lines.map(pathOf).join("")}" stroke="var(--line)" stroke-width="0.4" />`
  }
  addMenu(controls, "Align", Object.keys(anchors), (align) => {
    options.align = align
    options.x = anchors[align]
    draw()
  })
  addSlider(controls, "Width", { min: 60, max: 140, step: 1, value: 100 }, (maxWidth) => {
    options.maxWidth = maxWidth
    draw()
  })
  addSlider(controls, "Letter spacing", { min: -0.5, max: 2, step: 0.1, value: 0 }, (letterSpacing) => {
    options.letterSpacing = letterSpacing
    draw()
  })
  draw()
}
