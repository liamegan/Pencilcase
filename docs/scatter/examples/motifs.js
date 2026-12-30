import { draw } from "@liamegan1/easel"
import { distance } from "@liamegan1/flowlines"
import { scatter } from "@liamegan1/scatter"

const page = { width: 160, height: 100 }
const blob = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2
  const r = 36 + 6 * Math.sin(a * 3) + 3 * Math.cos(a * 5)
  return [80 + r * 1.6 * Math.cos(a), 50 + r * Math.sin(a)]
})

/** Three strokes that cross at a point. */
const star = ([x, y], size, turn) =>
  [0, 1, 2].map((i) => {
    const a = turn + (i * Math.PI) / 3
    const [dx, dy] = [size * Math.cos(a), size * Math.sin(a)]
    return [[x - dx, y - dy], [x + dx, y + dy]]
  })

const size = 2.4
const edge = distance([blob])

export default (svg) => {
  // Empty near the edge, so that no star crosses it.
  const spacing = (x, y) => (edge(x, y) < -size - 0.6 ? size * 2 + 0.8 : Infinity)
  const lines = scatter([blob], { spacing }).flatMap((point, i) => star(point, size, i))
  draw(
    svg,
    [
      { lines, stroke: "var(--line)", strokeWidth: 0.4 },
      { lines: [{ points: blob, closed: true }], stroke: "var(--accent)", strokeWidth: 0.6 },
    ],
    page
  )
}
