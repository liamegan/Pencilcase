import { draw } from "@liamegan1/easel"
import { fromPolygons, trace } from "contourist"
import { plan } from "@liamegan1/penup"
import { combine, polar, square } from "svgriddle"
import { addCheckbox } from "./draw.js"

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
  const hidden = new Set()

  const redraw = () => {
    // Penup's layers are ready for Easel as they are.
    const shown = plot.layers.filter(({ name }) => !hidden.has(name))
    draw(svg, shown, page)
  }
  for (const { name } of plot.layers) {
    addCheckbox(controls, name, (on) => {
      if (on) hidden.delete(name)
      else hidden.add(name)
      redraw()
    })
  }
  redraw()
}
