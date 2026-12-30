import { checkNotNegative, checkPositive, fill } from "@liamegan1/shared"
import { lengthOf } from "./lines.js"
import { travelOf } from "./order.js"

/**
 * @typedef {import("./index.js").Layer} Layer
 * @typedef {import("./index.js").LayerStats} LayerStats
 * @typedef {import("./index.js").Stats} Stats
 * @typedef {import("./index.js").StatsOptions} StatsOptions
 */

/**
 * Each layer is timed as a run of its own, from home and back, as pens are changed there.
 * @type {(layers: Layer[], home: readonly [number, number], options?: StatsOptions) => Stats}
 */
const statsOf = (layers, home, options) => {
  // Rough figures for an AxiDraw.
  const speeds = fill("options", options, { drawSpeed: 50, travelSpeed: 150, liftTime: 0.3 })
  const drawSpeed = checkPositive("drawSpeed", speeds.drawSpeed)
  const travelSpeed = checkPositive("travelSpeed", speeds.travelSpeed)
  const liftTime = checkNotNegative("liftTime", speeds.liftTime)

  const each = layers.map(({ name, lines }) => {
    const penDown = lines.reduce((sum, line) => sum + lengthOf(line), 0)
    const penUp = lines.length ? travelOf(lines, home) : 0
    return {
      name,
      lines: lines.length,
      points: lines.reduce((sum, { points }) => sum + points.length, 0),
      penDown,
      penUp,
      seconds: penDown / drawSpeed + penUp / travelSpeed + lines.length * liftTime,
    }
  })
  /** @type {(key: Exclude<keyof LayerStats, "name">) => number} */
  const total = (key) => each.reduce((sum, layer) => sum + layer[key], 0)
  return {
    lines: total("lines"),
    points: total("points"),
    penDown: total("penDown"),
    penUp: total("penUp"),
    seconds: total("seconds"),
    layers: each,
  }
}

export { statsOf }
