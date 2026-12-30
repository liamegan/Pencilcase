import { fromPolygons, trace } from "contourist"

const page = { width: 160, height: 100 }
const shape = fromPolygons([[[30, 30], [130, 20], [120, 45], [40, 50]]])
const { lines } = trace(shape, {
  ...page,
  spacing: 9,
  from: { facing: 0, spread: Math.PI / 4, stopAtWalls: false },
})

// One leaf, drawn flat: x along the line, and y up from it.
const leaf = [
  [[0, 0], [1, -3], [4, -5], [6, -5], [5, -3], [2, -1], [0, 0]],
  [[0, 0], [6, -5]],
]

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  const paths = lines.flatMap((line) => {
    const leaves = line.every(7).flatMap(({ along }) => line.warp(leaf, { along }))
    return [line.path(), ...leaves.map((points) => `M${points.join("L")}`)]
  })
  svg.innerHTML = paths
    .map((d) => `<path d="${d}" stroke="var(--line)" stroke-width="0.4" />`)
    .join("")
}
