import { clip, hatch } from "@liamegan1/cutout"
import { fromPolygons, trace } from "contourist"
import { combine, polar, square } from "svgriddle"
import { pathOf } from "./shape.js"

const page = { width: 160, height: 100 }
const grid = combine([square({ cellWidth: 25, cellHeight: 25 }), polar({ spokes: 8, spacing: 20 })], {
  ...page,
  margin: 4,
})

const circle = Array.from({ length: 90 }, (_, i) => {
  const a = (i / 90) * Math.PI * 2
  return [80 + 12 * Math.cos(a), 50 + 12 * Math.sin(a)]
})
const waves = trace(fromPolygons([circle]), {
  ...page,
  spacing: 2,
  from: { stopAtWalls: false },
})

const hatched = grid.cells
  .filter(({ id }) => id % 3 === 0)
  .flatMap((cell) => hatch(cell.polygons(), { spacing: 1.5, angle: cell.id }))

// Several cells make one shape, so lines carry on from one to the next.
const others = grid.cells.filter(({ id }) => id % 3 === 1)
const contours = clip(waves.lines, others.flatMap((cell) => cell.polygons()))

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  const draw = (lines, colour) =>
    `<path d="${lines.map(pathOf).join("")}" stroke="${colour}" stroke-width="0.35" />`
  svg.innerHTML =
    draw(grid.strokeLines(), "var(--line)") + draw(hatched, "var(--line)") + draw(contours, "var(--accent)")
}
