import { combine, polar, square } from "svgriddle"

const page = { width: 160, height: 100, margin: 5 }
const grid = combine([square({ cellWidth: 26, cellHeight: 26, rotation: 0.3 }), polar({ rings: 2, spacing: 19, spokes: 5, rotation: 0.6 })], page)

export default (svg, controls) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  svg.innerHTML = `<path d="${grid.path()}" stroke="var(--line)" stroke-width="0.3" />
    <path class="reach" stroke="var(--accent)" stroke-width="0.4" />
    <circle class="mark" r="1.4" fill="var(--accent)" />`
  controls.innerHTML = `<output>Move over the grid</output>`

  const show = (x, y) => {
    const found = grid.snap(x, y, { maxDistance: 5 })
    const [px, py] = found?.point ?? [-10, -10]
    svg.querySelector(".mark").setAttribute("cx", px)
    svg.querySelector(".mark").setAttribute("cy", py)
    svg.querySelector(".reach").setAttribute("d", found ? `M${x} ${y}L${px} ${py}` : "")
    controls.querySelector("output").textContent = found ? `Snapped to: ${found.type}` : "Nothing in range"
  }
  svg.addEventListener("pointermove", (event) => {
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM().inverse()
    )
    show(x, y)
  })
}
