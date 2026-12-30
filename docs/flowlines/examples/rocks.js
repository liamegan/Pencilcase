import { draw } from "@liamegan1/easel"
import { around, curl, flow, noise } from "@liamegan1/flowlines"
import { addSlider } from "./controls.js"

const page = { width: 160, height: 100 }
const garden = [[5, 5], [155, 5], [155, 95], [5, 95]]

const circle = (cx, cy, r) =>
  Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * Math.PI * 2
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })
const rocks = [circle(48, 42, 14), circle(108, 60, 18), circle(132, 24, 7)]

// A steady tilt flows straight across, and the noise makes it wander.
const hills = noise({ seed: 4, scale: 70 })
const tilted = (x, y) => y + 12 * hills(x, y)

export default (svg, controls) => {
  const redraw = (reach) => {
    const field = curl(around(tilted, rocks, { reach }))
    const lines = flow(field, { shape: [garden, ...rocks], spacing: 2 })
    draw(
      svg,
      [
        { lines, stroke: "var(--line)", strokeWidth: 0.35 },
        { lines: rocks.map((points) => ({ points, closed: true })), stroke: "var(--accent)", strokeWidth: 0.6 },
      ],
      page
    )
  }
  addSlider(controls, "Reach", { min: 1, max: 40, step: 1, value: 12 }, redraw)
  redraw(12)
}
