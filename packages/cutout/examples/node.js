// Writes cutout.svg beside this file: a grid with some cells hatched and contour lines in others,
// and a space left clear in the middle.
import { writeFileSync } from "node:fs"
import { clip, hatch } from "@liamegan1/cutout"
import { plan } from "@liamegan1/penup"
import { fromPolygons, trace } from "contourist"
import { combine, polar, square } from "svgriddle"

const page = { width: 210, height: 297, margin: 15 }
const grid = combine([square({ cellWidth: 30, cellHeight: 30 }), polar({ spokes: 12, spacing: 25 })], page)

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

const shapeOf = (cells) => cells.flatMap((cell) => cell.polygons())
const hatched = grid.cells.filter(({ id }) => id % 3 === 0)
const contoured = grid.cells.filter(({ id }) => id % 3 === 1)

const layers = [
  { name: "grid", stroke: "#1b1b1b", strokeWidth: 0.4, lines: grid.strokeLines() },
  { name: "hatching", stroke: "#2b6cb0", lines: hatched.flatMap((cell) => hatch(cell.polygons(), { spacing: 1.5, angle: cell.id })) },
  { name: "contours", stroke: "#c8432b", lines: clip(rings.lines, shapeOf(contoured)) },
]
const clear = layers.map((layer) => ({ ...layer, lines: clip(layer.lines, [circle], { keep: "outside" }) }))

const plot = plan(clear, page)
const file = new URL("cutout.svg", import.meta.url)
writeFileSync(file, plot.toSVG({ title: "Hatching and contours in a grid" }))
console.log(`${plot.stats().lines} lines: ${file.pathname}`)
