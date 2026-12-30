// Writes flowlines.svg beside this file: flow round three rocks, with every other cell of a grid drawn closer.
import { writeFileSync } from "node:fs"
import { toSVG } from "@liamegan1/easel"
import { around, curl, flow, noise } from "@liamegan1/flowlines"
import { combine, square } from "svgriddle"

const page = { width: 210, height: 297, margin: 15 }

const circle = ([cx, cy, r]) =>
  Array.from({ length: 120 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })
const rocks = [
  [70, 90, 22],
  [142, 165, 28],
  [62, 230, 13],
]
// The rocks cross from cell to cell, so they can't be holes in each one.
const stopAt = (x, y) => rocks.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r)

// A steady tilt flows straight across, and the noise makes it wander.
const hills = noise({ seed: 7, scale: 90 })
const water = curl(around((x, y) => y + 25 * hills(x, y), rocks.map(circle), { reach: 15 }))

const grid = combine([square({ cellWidth: 45, cellHeight: 44.5 })], page)
const lines = grid.cells.flatMap((cell) =>
  flow(water, { shape: cell.polygons(), spacing: cell.id % 2 ? 1.6 : 3, stopAt })
)

const file = new URL("flowlines.svg", import.meta.url)
writeFileSync(
  file,
  toSVG([{ name: "water", lines, stroke: "#14303f", strokeWidth: 0.35 }], { ...page, unit: "mm", background: "#fff" })
)
console.log(file.pathname)
