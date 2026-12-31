import { combine, polar, square } from "svgriddle"

const page = { width: 160, height: 100, margin: 5 }
const grid = combine([square({ cellWidth: 22, cellHeight: 22, rotation: 0.4 }), polar({ rings: 3, spacing: 16 })], page)

export default (svg) => {
  const circles = grid.cells.map((cell) => {
    const { centre, radius } = cell.inscribedCircle()
    return `<circle cx="${centre[0]}" cy="${centre[1]}" r="${radius * 0.85}" fill="var(--accent)" />`
  })
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  svg.innerHTML = `${circles.join("")}<path d="${grid.path()}" stroke="var(--line)" stroke-width="0.3" />`
}
