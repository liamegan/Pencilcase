import { draw } from "@liamegan1/easel"
import { write } from "@liamegan1/lettering"
import { combine, polar, square } from "svgriddle"

const page = { width: 160, height: 100, margin: 6 }
const grid = combine([square({ cellWidth: 22, cellHeight: 22 }), polar({ spokes: 8, spacing: 13, rings: 3 })], page)
const chosen = grid.cells.filter(({ id }) => id % 3 === 0)
const { lines } = write("Easel", { size: 30, x: 80, y: 60, align: "center" })

const layers = [
  { name: "cells", lines: chosen.map((cell) => cell.path()), fill: "var(--accent)", stroke: "none", attributes: { opacity: 0.2 } },
  { name: "grid", lines: grid.strokes(), stroke: "var(--line)", strokeWidth: 0.3 },
  { name: "word", lines, stroke: "var(--accent)", strokeWidth: 1.2 },
]

export default (svg) => draw(svg, layers, page)
