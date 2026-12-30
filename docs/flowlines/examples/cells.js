import { draw } from "@liamegan1/easel"
import { angles, flow, noise } from "@liamegan1/flowlines"
import { combine, polar, square } from "svgriddle"

const page = { width: 160, height: 100, margin: 5 }
const grid = combine([square({ cellWidth: 30, cellHeight: 30 }), polar({ spokes: 6, spacing: 20, rings: 2 })], page)
const hills = noise({ seed: 9, scale: 50 })

const lines = grid.cells.flatMap((cell) => {
  // The same noise all over, turned further round for each cell.
  const field = angles((x, y) => hills(x, y) * 2 + cell.id)
  return flow(field, { shape: cell.polygons(), spacing: 1.8 })
})

const layers = [
  { lines, stroke: "var(--line)", strokeWidth: 0.35 },
  { lines: grid.strokes(), stroke: "var(--accent)", strokeWidth: 0.6 },
]

export default (svg) => draw(svg, layers, page)
