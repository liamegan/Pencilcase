import { draw } from "@liamegan1/easel"
import { packMotifs } from "@liamegan1/scatter"

const page = { width: 160, height: 100 }
const box = [[5, 5], [155, 5], [155, 95], [5, 95]]

const loop = (count, radiusOf) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return [radiusOf(i) * Math.sin(a), -radiusOf(i) * Math.cos(a)]
  })
const star = [loop(10, (i) => (i % 2 ? 3 : 7))]
// The second loop is a hole, so there's room for more inside it.
const ring = [loop(48, () => 9), loop(48, () => 7)]

const placed = packMotifs([box], [star, ring], { min: 0.3, max: 2, gap: 0.5 })
const linesOf = (kind) => placed.filter(({ motif }) => motif === kind).flatMap(({ lines }) => lines)

export default (svg) => {
  draw(
    svg,
    [
      { name: "stars", lines: linesOf(0), stroke: "var(--line)", strokeWidth: 0.4 },
      { name: "rings", lines: linesOf(1), stroke: "var(--accent)", strokeWidth: 0.6 },
    ],
    page
  )
}
