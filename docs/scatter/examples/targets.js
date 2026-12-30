import { draw } from "@liamegan1/easel"
import { pack } from "@liamegan1/scatter"

const page = { width: 160, height: 100 }
const box = [[5, 5], [155, 5], [155, 95], [5, 95]]

const ring = ([x, y], radius) => ({
  points: Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2
    return [x + radius * Math.cos(a), y + radius * Math.sin(a)]
  }),
  closed: true,
})

export default (svg) => {
  const lines = pack([box], { min: 1.5, max: 16, gap: 0.8 }).flatMap(({ centre, radius }) =>
    Array.from({ length: Math.ceil(radius / 1.5) }, (_, i) => ring(centre, radius - i * 1.5))
  )
  draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.4 }], page)
}
