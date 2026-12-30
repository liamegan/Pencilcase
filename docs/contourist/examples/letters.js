import { fromPolygons, trace } from "contourist"
import { blob } from "./blob.js"

const page = { width: 160, height: 100 }
const { lines } = trace(fromPolygons([blob(80, 50, 46)]), { ...page, spacing: 5.5 })

const letters = [..."Round and round the ragged rock · "]
const SIZE = 4

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)

  // A canvas measures each letter as the browser will draw it.
  const c = document.createElement("canvas").getContext("2d")
  c.font = "100px sans-serif"
  const widths = letters.map((letter) => (c.measureText(letter).width / 100) * SIZE)

  svg.innerHTML = lines
    .flatMap((line) =>
      // Rings run anticlockwise, so turn them round for text that reads from outside.
      line.reversed().place(widths, { repeat: true, maxTurn: 0.9 })
    )
    .map(
      ({ index, transform }) =>
        `<text transform="${transform}" font-size="${SIZE}" font-family="sans-serif"
          text-anchor="middle" fill="var(--line)">${letters[index]}</text>`
    )
    .join("")
}
