import { fromPolygons, trace } from "contourist"
import { blob } from "./blob.js"

const page = { width: 160, height: 100 }
const { lines } = trace(fromPolygons([blob(80, 50, 46)]), { ...page, spacing: 8 })

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  const ticks = lines
    .flatMap((line) => line.every(3))
    .map(({ x, y, normal }) => `M${x} ${y}l${normal[0] * 3} ${normal[1] * 3}`)

  svg.innerHTML = `${lines
    .map((line) => `<path d="${line.path()}" stroke="var(--line)" stroke-width="0.4" />`)
    .join("")}
    <path d="${ticks.join("")}" stroke="var(--accent)" stroke-width="0.5" />`
}
