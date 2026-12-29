import { fromPolygons, trace } from "contourist"
import { plan } from "@liamegan1/penup"
import { combine, polar, square } from "svgriddle"
import { addCheckbox, pathOf } from "./draw.js"

const page = { width: 160, height: 100, margin: 6 }
const grid = combine([square({ cellWidth: 25, cellHeight: 25 }), polar({ spokes: 8, spacing: 20 })], page)

const chosen = grid.cells.filter(({ id }) => id % 3 === 0)
const rings = trace(fromPolygons(chosen.flatMap((cell) => cell.polygons())), {
  width: page.width,
  height: page.height,
  spacing: 1.5,
  resolution: 800,
})

const plot = plan(
  [
    { name: "grid", stroke: "var(--line)", strokeWidth: 0.5, lines: grid.strokeLines() },
    // The outermost ring runs along the grid's own lines, which the other pen draws.
    {
      name: "rings",
      stroke: "var(--accent)",
      strokeWidth: 0.3,
      lines: rings.lines.filter(({ step }) => step > 0),
    },
  ],
  page
)

export default (svg, controls) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  const hidden = new Set()

  const draw = () => {
    svg.innerHTML = plot.layers
      .filter(({ name }) => !hidden.has(name))
      .map(
        ({ stroke, strokeWidth, lines }) =>
          `<path d="${lines.map(pathOf).join("")}" stroke="${stroke}" stroke-width="${strokeWidth}" />`
      )
      .join("")
  }
  for (const { name } of plot.layers) {
    addCheckbox(controls, name, (on) => {
      if (on) hidden.delete(name)
      else hidden.add(name)
      draw()
    })
  }
  draw()
}
