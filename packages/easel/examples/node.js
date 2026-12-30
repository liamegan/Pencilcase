// Writes easel.svg beside this file: a grid with some cells filled and others ringed, and a title.
import { writeFileSync } from "node:fs"
import { clip } from "@liamegan1/cutout"
import { toSVG } from "@liamegan1/easel"
import { write } from "@liamegan1/lettering"
import { fromPolygons, trace } from "contourist"
import { combine, polar, square } from "svgriddle"

const page = { width: 210, height: 297, margin: 15 }
const grid = combine([square({ cellWidth: 30, cellHeight: 30 }), polar({ spokes: 12, spacing: 25 })], page)
const filled = grid.cells.filter(({ id }) => id % 4 === 0)
const ringed = grid.cells.filter(({ id }) => id % 4 === 2)

const circle = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2
  return [105 + 30 * Math.cos(a), 148.5 + 30 * Math.sin(a)]
})
const rings = trace(fromPolygons([circle]), {
  width: page.width,
  height: page.height,
  spacing: 2,
  from: { stopAtWalls: false },
})

const layers = [
  { name: "cells", lines: filled.map((cell) => cell.path()), fill: "#dbe7f3", stroke: "none" },
  { name: "rings", lines: clip(rings.lines, ringed.flatMap((cell) => cell.polygons())), stroke: "#c8432b" },
  // Path data keeps the circles as true arcs.
  { name: "grid", lines: grid.strokes(), stroke: "#1b1b1b", strokeWidth: 0.4 },
  { name: "title", lines: write("Cells & Rings", { size: 9, x: 105, y: 291, align: "center" }).lines },
]

const file = new URL("easel.svg", import.meta.url)
writeFileSync(file, toSVG(layers, { ...page, unit: "mm", title: "Cells & Rings", background: "#fff" }))
console.log(file.pathname)
