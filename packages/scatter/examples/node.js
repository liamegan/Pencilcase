// Writes scatter.svg beside this file: a grid with packed circles in some cells, and dots in the rest.
import { writeFileSync } from "node:fs"
import { toSVG } from "@liamegan1/easel"
import { pack, scatter } from "@liamegan1/scatter"
import { combine, polar } from "svgriddle"

const page = { width: 210, height: 297, margin: 15 }
const grid = combine([polar({ rings: 5, spacing: 26, spokes: 8, inner: 12 })], page)

const circles = []
const dots = []
for (const cell of grid.cells) {
  const shape = cell.polygons()
  if (cell.id % 2) circles.push(...pack(shape, { min: 0.6, max: 9, gap: 0.5, seed: cell.id }))
  // A line that ends where it starts draws a dot.
  else dots.push(...scatter(shape, { spacing: 2.2, seed: cell.id }).map((point) => [point, point]))
}

const file = new URL("scatter.svg", import.meta.url)
const layers = [
  { name: "circles", lines: circles, stroke: "#14303f", strokeWidth: 0.35 },
  { name: "dots", lines: dots, stroke: "#c8553d", strokeWidth: 0.7 },
]
writeFileSync(file, toSVG(layers, { ...page, unit: "mm", background: "#fff" }))
console.log(file.pathname)
