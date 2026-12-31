import { draw } from "@liamegan1/easel"
import { combine, polar, triangular } from "svgriddle"

const page = { width: 160, height: 100, margin: 5 }
const triangles = triangular({ side: 16 })
const circles = polar({ rings: 4, spacing: 11, spokes: 6, rotation: 0.3 })
const grid = combine([triangles, circles], page)

/** One grid's lines, joined into long strokes. */
const linesOf = (one) => grid.strokeLines(grid.edges.filter((edge) => edge.grid === one))

export default (svg) => {
  draw(
    svg,
    [
      { name: "triangles", lines: linesOf(triangles), stroke: "var(--line)", strokeWidth: 0.3 },
      { name: "circles", lines: linesOf(circles), stroke: "var(--accent)", strokeWidth: 0.9 },
    ],
    page
  )
}
