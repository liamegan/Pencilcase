// Writes plot.svg beside this file: a grid in black, with rings in red inside some of its cells.
import { writeFileSync } from "node:fs"
import { fromPolygons, trace } from "contourist"
import { plan } from "@liamegan1/penup"
import { combine, polar, square } from "svgriddle"

const page = { width: 210, height: 297, margin: 15 }
const grid = combine([square({ cellWidth: 30, cellHeight: 30 }), polar({ spokes: 12, spacing: 25 })], page)

const chosen = grid.cells.filter(({ id }) => id % 3 === 0)
const rings = trace(fromPolygons(chosen.flatMap((cell) => cell.polygons())), {
  width: page.width,
  height: page.height,
  spacing: 1.5,
  resolution: 1024,
})

const layers = [
  { name: "grid", stroke: "#1b1b1b", strokeWidth: 0.4, lines: grid.strokeLines() },
  // The outermost ring runs along the grid's own lines, which the black pen draws.
  { name: "rings", stroke: "#c8432b", lines: rings.lines.filter(({ step }) => step > 0) },
]
const plot = plan(layers, page)

const file = new URL("plot.svg", import.meta.url)
writeFileSync(file, plot.toSVG({ title: "Rings in a grid" }))

const minutes = (seconds) => `${(seconds / 60).toFixed(1)} minutes`
const untidied = plan(layers, { ...page, simplify: false, dedupe: false, join: false, order: false })
const { lines, seconds } = plot.stats()
console.log(
  `${lines} lines, about ${minutes(seconds)} (${minutes(untidied.stats().seconds)} untidied): ${file.pathname}`
)
