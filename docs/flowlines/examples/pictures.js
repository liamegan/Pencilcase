import { noise } from "@liamegan1/flowlines"

// What every drawing on the functions page has in common.
const page = { width: 160, height: 80 }
const outline = [[5, 5], [155, 5], [155, 75], [5, 75]]
const hills = noise({ seed: 7, scale: 60 })
const rock = Array.from({ length: 90 }, (_, i) => {
  const a = (i / 90) * Math.PI * 2
  return [52 + 16 * Math.cos(a), 40 + 16 * Math.sin(a)]
})
const inRock = (x, y) => Math.hypot(x - 52, y - 40) < 16

/** Calls `make` with evenly spaced points, and keeps what it returns. */
const eachPoint = (step, skip, make) => {
  const lines = []
  for (let y = 5 + step / 2; y < 75; y += step)
    for (let x = 5 + step / 2; x < 155; x += step) if (!skip?.(x, y)) lines.push(make(x, y))
  return lines
}

/** A dot for each point of a surface, bigger where it's higher. */
const dots = (surface, skip) => ({
  lines: eachPoint(2.5, skip, (x, y) => {
    const r = Math.min(1.2, Math.max(0.1, 0.6 + surface(x, y) * 0.9))
    return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
  }),
  fill: "var(--line)",
  stroke: "none",
})

/** An arrow for each point of a field. */
const arrows = (field, skip) => ({
  lines: eachPoint(5, skip, (x, y) => {
    const [dx, dy] = field(x, y)
    const length = Math.hypot(dx, dy) || 1
    const [ux, uy] = [(dx / length) * 1.8, (dy / length) * 1.8]
    const [tx, ty] = [x + ux, y + uy]
    const barb = (side) => [tx - ux * 0.6 - uy * 0.4 * side, ty - uy * 0.6 + ux * 0.4 * side]
    return `M${x - ux} ${y - uy}L${tx} ${ty}M${barb(1)}L${tx} ${ty}L${barb(-1)}`
  }),
  stroke: "var(--line)",
  strokeWidth: 0.35,
})

const rockLayer = { lines: [{ points: rock, closed: true }], stroke: "var(--accent)", strokeWidth: 0.6 }

export { arrows, dots, hills, inRock, outline, page, rock, rockLayer }
