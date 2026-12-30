import { plan } from "@liamegan1/penup"
import { CONFIG } from "./config.js"

const crossesOf = ({ vertices }) => {
  const s = CONFIG.plot.crossSize / 2
  return vertices.flatMap(({ x, y }) => [
    [[x - s, y], [x + s, y]],
    [[x, y - s], [x, y + s]],
  ])
}

/**
 * The chosen layers, tidied and put in order for a pen plotter.
 * @param {{width: number, height: number}} page
 * @param {Object} combined
 * @param {Iterable<number>} drawn Indices of drawn cells.
 * @param {{drawing: boolean, grid: boolean, vertices: boolean}} layers
 * @returns {import("@liamegan1/penup").Plot}
 */
const plotOf = ({ width, height }, combined, drawn, layers) => {
  const pens = []
  const add = (name, lines) =>
    pens.push({ name, lines, strokeWidth: CONFIG.plot.strokeWidth })
  const cells = [...drawn].map((id) => combined.cells[id])
  if (layers.drawing && cells.length) add("Drawing", combined.strokeLines(cells))
  if (layers.grid) add("Combined grid", combined.strokeLines())
  if (layers.vertices) add("Vertices", crossesOf(combined))
  return plan(pens, { width, height })
}

/** A rough time in words. @param {number} seconds */
const timeInWords = (seconds) => {
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return "under a minute"
  const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`
  if (minutes < 60) return `about ${count(minutes, "minute")}`
  const rest = minutes % 60
  const hours = count(Math.floor(minutes / 60), "hour")
  return `about ${hours}${rest ? ` ${count(rest, "minute")}` : ""}`
}

export { plotOf, timeInWords }
