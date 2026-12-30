import { checkPositive, checkText, fill, readLines } from "@liamegan1/shared"
import { dedupeLines } from "./dedupe.js"
import { joinLines } from "./join.js"
import { resolveOptions } from "./options.js"
import { orderLines } from "./order.js"
import { cutToPage } from "./page.js"
import { simplifyLines } from "./simplify.js"
import { statsOf } from "./stats.js"
import { plotSVG } from "./svg.js"

/**
 * @typedef {import("./index.js").Layer} Layer
 * @typedef {import("./index.js").LayerInput} LayerInput
 * @typedef {import("./index.js").PlanOptions} PlanOptions
 * @typedef {import("./index.js").Plot} Plot
 */

/** @type {(given: LayerInput, i: number) => Layer} */
const readLayer = (given, i) => {
  const at = `layers[${i}]`
  const layer = fill(at, given, { name: "pen", stroke: "#000", strokeWidth: 0.3 }, ["lines"])
  return {
    name: checkText(`${at}.name`, layer.name),
    stroke: checkText(`${at}.stroke`, layer.stroke),
    strokeWidth: checkPositive(`${at}.strokeWidth`, layer.strokeWidth),
    lines: readLines(`${at}.lines`, given?.lines),
  }
}

/**
 * Gets lines ready for a pen plotter. Each layer is a pen, and its lines are cut to the
 * page, simplified, cleared of ink drawn twice, joined and put in order. Layers are never
 * mixed or moved, and what you pass in isn't changed.
 * @param {LayerInput[]} layers In the order to plot them.
 * @param {PlanOptions} options The page, and any steps to change or turn off.
 * @returns {Plot}
 * @throws {RangeError} A `RangeError` when a number is out of range.
 * @throws {TypeError} A `TypeError` when something isn't a line, or an option isn't known.
 */
const plan = (layers, options) => {
  if (!Array.isArray(layers)) throw new TypeError("layers must be a list.")
  const settings = resolveOptions(options)
  const { width, height, margin, home } = settings

  const tidied = layers.map(readLayer).map((layer) => {
    let { lines } = layer
    if (margin !== false) lines = cutToPage(lines, width, height, margin)
    if (settings.simplify !== false) lines = simplifyLines(lines, settings.simplify)
    // Before joining, as it can leave lines in pieces.
    if (settings.dedupe) lines = dedupeLines(lines, settings.dedupe)
    if (settings.join !== false) lines = joinLines(lines, settings.join)
    if (settings.order) lines = orderLines(lines, home, settings.order.rotateClosed)
    return { ...layer, lines }
  })

  return {
    width,
    height,
    layers: tidied,
    toSVG: (svgOptions) => plotSVG(tidied, settings, svgOptions),
    stats: (statsOptions) => statsOf(tidied, home, statsOptions),
  }
}

export { plan }
