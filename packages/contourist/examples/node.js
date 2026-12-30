// Writes letters.svg beside this file: a sentence set along waves that leave the top of a circle.
import { writeFileSync } from "node:fs"
import { fromPolygons, trace } from "contourist"

const page = { width: 210, height: 297 }
const circle = Array.from({ length: 120 }, (_, i) => {
  const a = (i / 120) * Math.PI * 2
  return [105 + 45 * Math.cos(a), 110 + 45 * Math.sin(a)]
})
const { lines } = trace(fromPolygons([circle]), {
  ...page,
  spacing: 7,
  from: { facing: 0, spread: 1.4, stopAtWalls: false },
})

const letters = [..."the sea the sea the open sea ~ "]
// Every letter of a monospaced font is about 0.6 of its size wide.
const size = 5
const widths = letters.map(() => size * 0.6)

const text = lines
  .map((line) => {
    // Turn round any line that would be upside down in the middle.
    const { angle } = line.at(line.length / 2)
    return Math.abs(angle) > Math.PI / 2 ? line.reversed() : line
  })
  .flatMap((line) => line.place(widths, { repeat: true, maxTurn: 0.9, across: 1 }))
  .map(({ index, transform }) => `<text transform="${transform}">${letters[index]}</text>`)

const file = new URL("letters.svg", import.meta.url)
writeFileSync(
  file,
  `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297"
  font-family="monospace" font-size="${size}" text-anchor="middle">
${text.join("\n")}
</svg>
`
)
console.log(`${text.length} letters on ${lines.length} lines: ${file.pathname}`)
