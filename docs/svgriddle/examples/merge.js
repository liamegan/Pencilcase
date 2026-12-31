import { combine, hexagonal, polar } from "svgriddle"

const page = { width: 160, height: 100, margin: 5 }
const grid = combine([hexagonal({ side: 13 }), polar({ rings: 3, spacing: 14, spokes: 7 })], page)
const chosen = new Set(grid.cells.filter(({ point: [x, y] }) => Math.hypot(x - 80, y - 50) < 30))

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  svg.style.cursor = "pointer"
  svg.innerHTML = `<path d="${grid.path()}" stroke="var(--line)" stroke-width="0.2" opacity="0.5" />
    <path class="shape" fill="var(--accent)" fill-opacity="0.2" fill-rule="evenodd"
      stroke="var(--accent)" stroke-width="1" />`

  const draw = () => {
    const d = chosen.size ? grid.merge(chosen).path() : ""
    svg.querySelector(".shape").setAttribute("d", d)
  }
  svg.addEventListener("click", (event) => {
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM().inverse()
    )
    const cell = grid.cellAt(x, y)
    if (!cell) return
    if (!chosen.delete(cell)) chosen.add(cell)
    draw()
  })
  draw()
}
