import { draw } from "@liamegan1/easel"
import { write } from "@liamegan1/lettering"
import { addMenu, addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const text = "The quick brown fox jumps over the lazy dog, then has a long rest by the river."
const anchors = { start: 10, center: 80, end: 150 }

export default (svg, controls) => {
  const options = { size: 9, x: 10, y: 14, align: "start", maxWidth: 100 }

  const redraw = () => {
    const { lines } = write(text, options)
    draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.4 }], page)
  }
  addMenu(controls, "Align", Object.keys(anchors), (align) => {
    options.align = align
    options.x = anchors[align]
    redraw()
  })
  addSlider(controls, "Width", { min: 60, max: 140, step: 1, value: 100 }, (maxWidth) => {
    options.maxWidth = maxWidth
    redraw()
  })
  addSlider(controls, "Letter spacing", { min: -0.5, max: 2, step: 0.1, value: 0 }, (letterSpacing) => {
    options.letterSpacing = letterSpacing
    redraw()
  })
  redraw()
}
