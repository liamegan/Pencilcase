// Writes turtleman.svg beside this file: a Hilbert curve, which visits every part of a square with one line.
import { writeFileSync } from "node:fs"
import { Turtleman } from "turtleman"

const LEVELS = 6
const cells = 2 ** LEVELS - 1
const size = 600
const margin = 30
const step = (size - margin * 2) / cells

const turtle = new Turtleman({
  width: size,
  height: size,
  startPosition: [margin, margin],
  strokeColour: "#14303f",
  strokeWidth: 3,
})

const hilbert = (level, turn) => {
  if (!level) return
  turtle.right(turn)
  hilbert(level - 1, -turn)
  turtle.forward(step)
  turtle.left(turn)
  hilbert(level - 1, turn)
  turtle.forward(step)
  hilbert(level - 1, turn)
  turtle.left(turn)
  turtle.forward(step)
  hilbert(level - 1, -turn)
  turtle.right(turn)
}
hilbert(LEVELS, Math.PI / 2)

const file = new URL("turtleman.svg", import.meta.url)
writeFileSync(file, turtle.toSVG())
console.log(file.pathname)
