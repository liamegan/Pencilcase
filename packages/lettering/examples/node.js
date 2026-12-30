// Writes lettering.svg beside this file: a sentence set along contour rings, with a title under them.
import { writeFileSync } from "node:fs"
import { write } from "@liamegan1/lettering"
import { plan } from "@liamegan1/penup"
import { fromPolygons, trace } from "contourist"

const page = { width: 210, height: 297 }
const blob = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2
  const r = 70 + 14 * Math.sin(a * 3)
  return [105 + r * Math.cos(a), 125 + r * Math.sin(a)]
})
const rings = trace(fromPolygons([blob]), { ...page, spacing: 7 }).lines

const { letters } = write("round and round the ragged rock · ", { size: 5 })
const widths = letters.map(({ width }) => width)
const words = rings.flatMap((ring) =>
  // Rings run anticlockwise, so turn them round for text that reads from outside.
  ring
    .reversed()
    .place(widths, { repeat: true, maxTurn: 0.9 })
    .flatMap((spot) => letters[spot.index].at(spot))
)

const title = write("Rings & Rivers", { size: 14, x: 105, y: 245, align: "center" })
const note = write("The pen draws along each letter rather than round it, so text plots quickly and stays crisp at small sizes.", {
  size: 5,
  x: 105,
  y: 256,
  align: "center",
  maxWidth: 110,
})

const plot = plan(
  [
    { name: "rings", stroke: "#2b6cb0", lines: words },
    { name: "title", stroke: "#1b1b1b", strokeWidth: 0.4, lines: [...title.lines, ...note.lines] },
  ],
  page
)
const file = new URL("lettering.svg", import.meta.url)
writeFileSync(file, plot.toSVG({ title: "Rings & Rivers" }))
console.log(`${plot.stats().lines} lines: ${file.pathname}`)
