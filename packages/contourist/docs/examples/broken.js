import { fromPolygons, trace } from "contourist"
import { blob } from "./blob.js"

const page = { width: 160, height: 100 }
const { lines } = trace(fromPolygons([blob(80, 50, 46)]), {
  ...page,
  spacing: 7,
  gaps: { start: 0.35, end: 0.6, size: 10 },
})

// Each part knows the line it came from, so take one of each.
const wholes = [...new Map(lines.map((line) => [line.source, line.whole])).values()]

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  const dots = wholes
    .flatMap((line) => line.every(2.5))
    .map(({ x, y }) => `<circle cx="${x}" cy="${y}" r="0.35" fill="var(--line)" />`)

  svg.innerHTML =
    dots.join("") +
    lines
      .map((line) => `<path d="${line.path()}" stroke="var(--accent)" stroke-width="1.2" stroke-linecap="round" />`)
      .join("")
}
