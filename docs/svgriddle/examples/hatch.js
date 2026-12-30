import { hatch } from "@liamegan1/cutout"
import { combine, hexagonal, concentric } from "svgriddle"

const page = { width: 160, height: 100, margin: 5 }
const grid = combine([hexagonal({ side: 16 }), concentric({ rings: 3, spacing: 14 })], page)

export default (svg, controls) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  svg.innerHTML = `<path d="${grid.path()}" stroke="var(--line)" stroke-width="0.3" />
    <path class="hatch" stroke="var(--accent)" stroke-width="0.3" />`
  controls.innerHTML = `<label>Spacing <input type="range" min="0.8" max="5" step="0.1" value="1.6" /></label>`
  const slider = controls.querySelector("input")

  const draw = () => {
    const spacing = slider.valueAsNumber
    const lines = grid.cells.flatMap((cell) => hatch(cell.polygons(), { spacing, angle: cell.id * 0.7 }))
    svg.querySelector(".hatch").setAttribute("d", lines.map(({ points }) => `M${points.join("L")}`).join(""))
  }
  controls.addEventListener("input", draw)
  draw()
}
