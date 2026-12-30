import { draw } from "@liamegan1/easel"
import { write } from "@liamegan1/lettering"
import { fromPolygons, trace } from "contourist"

const page = { width: 160, height: 100 }
const blob = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2
  const r = 38 + 6 * Math.sin(a * 3)
  return [80 + r * 1.5 * Math.cos(a), 50 + r * Math.sin(a)]
})
const rings = trace(fromPolygons([blob]), { ...page, spacing: 6.5 }).lines

const { letters } = write("round and round the ragged rock · ", { size: 5 })
const widths = letters.map((letter) => letter.width)

const lines = rings.flatMap((ring) =>
  // Rings run anticlockwise, so turn them round for text that reads from outside.
  ring
    .reversed()
    .place(widths, { repeat: true, maxTurn: 0.9 })
    .flatMap((spot) => letters[spot.index].at(spot))
)

export default (svg) => {
  draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.35 }], page)
}
