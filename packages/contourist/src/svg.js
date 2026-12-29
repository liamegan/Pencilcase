import { fill } from "./options.js"

/**
 * @typedef {import("./line.js").Line} Line
 * @typedef {import("./index.js").SVGOptions} SVGOptions
 */

/** @type {Record<string, string>} */
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }

/** @type {(attributes: Record<string, string | number | null | undefined>) => string} */
const attributesOf = (attributes) =>
  Object.entries(attributes)
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([name, value]) => ` ${name}="${String(value).replace(/[&<>"]/g, (c) => ESCAPES[c])}"`)
    .join("")

/**
 * A whole SVG file, with a group for each kind of line.
 * @type {(lines: Line[], width: number, height: number, options?: SVGOptions) => string}
 */
const drawingSVG = (lines, width, height, options) => {
  const { stroke, strokeWidth, unit, decimals, attributes } = fill("options", options, {
    stroke: /** @type {SVGOptions["stroke"]} */ ("#000"),
    strokeWidth: /** @type {SVGOptions["strokeWidth"]} */ (Math.max(width, height) / 1000),
    unit: "",
    decimals: 2,
    attributes: /** @type {SVGOptions["attributes"]} */ (undefined),
  }, ["attributes"])

  /** @type {Map<string, Line[]>} */
  const groups = new Map()
  for (const line of lines) {
    const name = line.side === "outside" ? `outside-${line.kind}` : `${line.kind}`
    groups.set(name, [...(groups.get(name) ?? []), line])
  }

  /** What every line shares goes on the file, and the rest on each line. */
  const shared = {
    fill: "none",
    stroke: typeof stroke === "function" ? null : stroke,
    "stroke-width": typeof strokeWidth === "function" ? null : strokeWidth,
    "stroke-linejoin": "round",
  }
  const body = [...groups].map(([name, group]) => {
    const paths = group.map((line) => {
      const own = {
        stroke: typeof stroke === "function" ? stroke(line) : null,
        "stroke-width": typeof strokeWidth === "function" ? strokeWidth(line) : null,
        ...attributes?.(line),
      }
      return `<path${attributesOf(own)} d="${line.path(decimals)}"/>`
    })
    return `<g id="${name}">\n${paths.join("\n")}\n</g>`
  })
  const root = attributesOf({
    width: unit ? `${width}${unit}` : null,
    height: unit ? `${height}${unit}` : null,
    viewBox: `0 0 ${width} ${height}`,
    ...shared,
  })
  return `<svg xmlns="http://www.w3.org/2000/svg"${root}>\n${body.join("\n")}\n</svg>\n`
}

export { drawingSVG }
