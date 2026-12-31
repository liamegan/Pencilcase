import { draw } from "@liamegan1/easel"
import { packMotifs } from "@liamegan1/scatter"
import { addMenu, addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const box = [[5, 5], [155, 5], [155, 95], [5, 95]]

/** One side of a leaf, from its stem to its tip. */
const side = (width) =>
  Array.from({ length: 16 }, (_, i) => [i * 1.25 - 10, width * Math.sin((i / 16) * Math.PI)])
const leaf = {
  shape: [[...side(-3.2), [10, 0], ...side(3.2).slice(1).reverse()]],
  lines: [[[-10, 0], [6, 0]]],
}

export default (svg, controls) => {
  const options = { min: 0.45, max: 1.6, gap: 0.6, rotate: true }
  const redraw = () => {
    const lines = packMotifs([box], [leaf], options).flatMap((placed) => placed.lines)
    draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.4 }], page)
  }
  const change = (name) => (value) => {
    options[name] = value
    redraw()
  }
  addSlider(controls, "Largest", { min: 0.5, max: 3, step: 0.1, value: options.max }, change("max"))
  addSlider(controls, "Gap", { min: 0, max: 3, step: 0.1, value: options.gap }, change("gap"))
  addMenu(controls, "Turn to fit", ["yes", "no"], (choice) => change("rotate")(choice === "yes"))
  redraw()
}
