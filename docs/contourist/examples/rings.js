import { fromPolygons, trace } from "contourist"
import { blob } from "./blob.js"

const page = { width: 160, height: 100 }
const { lines } = trace(fromPolygons([blob(80, 50, 46)]), { ...page, spacing: 3 })

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  svg.innerHTML = lines
    .map((line) => `<path d="${line.path()}" stroke="var(--line)" stroke-width="0.4" />`)
    .join("")
}
