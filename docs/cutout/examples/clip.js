import { clip } from "@liamegan1/cutout"
import { addMenu } from "./controls.js"
import { pathOf, star } from "./shape.js"

const page = { width: 160, height: 100 }
const shape = [star(80, 53, 46)]

const waves = Array.from({ length: 48 }, (_, row) =>
  Array.from({ length: 161 }, (_, x) => [x, row * 2 + 3 + 1.5 * Math.sin(x / 6 + row / 4)])
)

export default (svg, controls) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)

  const draw = (keep) => {
    svg.innerHTML = clip(waves, shape, { keep })
      .map((line) => `<path d="${pathOf(line)}" stroke="var(--line)" stroke-width="0.4" />`)
      .join("")
  }
  addMenu(controls, "Keep", ["inside", "outside"], draw)
  draw("inside")
}
