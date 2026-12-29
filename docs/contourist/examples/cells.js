import { createTracer, fromPolygons } from "contourist"
import { combine, polar, triangular } from "svgriddle"

const page = { width: 160, height: 100 }
const grid = combine([triangular({ side: 40 }), polar({ rings: 2, spacing: 22, spokes: 6 })], {
  ...page,
  margin: 4,
})

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  const tracer = createTracer()
  svg.innerHTML = grid.cells
    .flatMap((cell, i) => {
      const options = { ...page, resolution: 400, spacing: 1.2 + (i % 4) * 0.7 }
      return tracer.trace(fromPolygons(cell.polygons()), options).lines
    })
    .map((line) => `<path d="${line.path()}" stroke="var(--line)" stroke-width="0.3" />`)
    .join("")
}
