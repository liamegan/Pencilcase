import { clip, hatch } from "@liamegan1/cutout"
import { draw } from "@liamegan1/easel"
import { fromPolygons, trace } from "contourist"
import { combine, polar, square } from "svgriddle"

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
  draw(
    svg,
    [
      { lines: grid.strokeLines(), stroke: "var(--line)", strokeWidth: 0.35 },
      { lines: hatched, stroke: "var(--line)", strokeWidth: 0.35 },
      { lines: contours, stroke: "var(--accent)", strokeWidth: 0.35 },
    ],
    page
  )
}
