import { checkNumber, checkText, fill } from "./options.js"

/**
 * @typedef {import("./index.js").Layer} Layer
 * @typedef {import("./index.js").SVGOptions} SVGOptions
 */

/** @type {Record<string, string>} */
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }

/** @type {(value: string | number) => string} */
const escape = (value) => String(value).replace(/[&<>"]/g, (c) => ESCAPES[c])

/** @type {(attributes: Record<string, string | number>) => string} */
const attributesOf = (attributes) =>
  Object.entries(attributes)
    .map(([name, value]) => ` ${name}="${escape(value)}"`)
    .join("")

/**
 * A whole SVG file. Each layer is an Inkscape layer labelled with its number, which
 * AxiDraw's software and vpype read as separate pens.
 * @type {(layers: Layer[], page: {width: number, height: number, unit: string}, options?: SVGOptions) => string}
 */
const plotSVG = (layers, { width, height, unit }, options) => {
  const { decimals, title, description, background } = fill("options", options, {
    decimals: 3,
    title: "",
    description: "",
    background: "",
  })
  checkNumber(
    "decimals",
    decimals,
    (v) => Number.isInteger(v) && v >= 0 && v <= 10,
    "a whole number from 0 to 10"
  )
  for (const [name, value] of Object.entries({ title, description, background }))
    checkText(name, value)

  // Adding 0 turns -0 into 0.
  /** @type {(v: number) => number} */
  const n = (v) => Number(v.toFixed(decimals)) + 0
  /** @type {(line: import("./index.js").Line) => string} */
  const pathOf = ({ points, closed }) =>
    `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}${closed ? "Z" : ""}`

  /** @type {Record<string, string>} */
  const size = unit ? { width: `${width}${unit}`, height: `${height}${unit}` } : {}
  const root = attributesOf({
    xmlns: "http://www.w3.org/2000/svg",
    "xmlns:inkscape": "http://www.inkscape.org/namespaces/inkscape",
    ...size,
    viewBox: `0 0 ${width} ${height}`,
  })
  const parts = [`<svg${root}>`]
  if (title) parts.push(`<title>${escape(title)}</title>`)
  if (description) parts.push(`<desc>${escape(description)}</desc>`)
  if (background) parts.push(`<rect${attributesOf({ width, height, fill: background })}/>`)
  layers.forEach(({ name, stroke, strokeWidth, lines }, i) => {
    const group = attributesOf({
      id: `layer${i + 1}`,
      "inkscape:groupmode": "layer",
      "inkscape:label": `${i + 1}-${name}`,
      fill: "none",
      stroke,
      "stroke-width": strokeWidth,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    })
    parts.push(`<g${group}>`)
    for (const line of lines) parts.push(`<path d="${pathOf(line)}"/>`)
    parts.push("</g>")
  })
  return `${parts.join("\n")}\n</svg>\n`
}

export { plotSVG }
