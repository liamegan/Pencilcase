import {
  attributesOf,
  checkPositive,
  checkText,
  checkWhole,
  escape,
  fill,
  pathOf as pathOfLine,
  readLine,
} from "@liamegan1/shared"

/**
 * @typedef {import("./index.js").Attributes} Attributes
 * @typedef {import("./index.js").Layer} Layer
 * @typedef {import("./index.js").LineInput} LineInput
 * @typedef {import("./index.js").PageOptions} PageOptions
 * @typedef {import("./index.js").Target} Target
 */

const UNITS = ["mm", "cm", "in", "pt", "pc", "px", ""]
const DECIMALS = 3
// Values are escaped, but a name can't be, so it has to be a real one.
const ATTRIBUTE = /^[a-z_][\w:.-]*$/i

/** @type {(name: string, attributes: unknown) => Attributes} */
const checkAttributes = (name, attributes) => {
  const given = fill(name, attributes, {}, Object.keys(attributes ?? {}))
  for (const key of Object.keys(given))
    if (!ATTRIBUTE.test(key)) throw new TypeError(`${name} has "${key}", which can't be an attribute's name.`)
  return given
}

/** @type {(name: string, line: unknown, decimals: number) => string} */
const dataOf = (name, line, decimals) => {
  if (typeof line === "string") return line
  const read = readLine(name, line)
  return read ? pathOfLine(read, decimals) : ""
}

/** @type {(decimals: unknown) => number} */
const checkDecimals = (decimals) => {
  checkWhole("decimals", decimals, 0)
  // More than this, and toFixed starts to show rounding errors.
  return Math.min(/** @type {number} */ (decimals), 15)
}

/**
 * SVG path data for one line, for when you're drawing it yourself. Lines with fewer than
 * two points give an empty string, and path data comes back as it is.
 * @param {LineInput} line
 * @param {number} [decimals=3] Decimal places to keep.
 * @returns {string}
 * @throws {TypeError} A `TypeError` when it isn't a line.
 * @throws {RangeError} A `RangeError` when `decimals` isn't a whole number, 0 or more.
 */
const pathOf = (line, decimals = DECIMALS) => dataOf("line", line, checkDecimals(decimals))

/** @type {(layer: Layer, name: string, nameKey: string, width: number, decimals: number) => string} */
const layerMarkup = (layer, name, nameKey, width, decimals) => {
  const settings = fill(name, layer ?? null, { stroke: "#000", strokeWidth: width, fill: "none" }, [
    "lines",
    "name",
    "attributes",
  ])
  const { stroke, strokeWidth, fill: colour } = settings
  const { lines, name: label, attributes } = layer
  checkText(`${name}.stroke`, stroke)
  checkText(`${name}.fill`, colour)
  // 0 is fine: it's how SVG draws no line at all.
  if (strokeWidth !== 0) checkPositive(`${name}.strokeWidth`, strokeWidth)
  if (label !== undefined) checkText(`${name}.name`, label)
  const given = typeof lines === "string" ? [lines] : lines
  if (typeof given?.[Symbol.iterator] !== "function")
    throw new TypeError(`${name}.lines must be a list of lines, or a string of path data.`)

  const each = typeof attributes === "function" ? attributes : null
  const paths = []
  let i = 0
  for (const line of given) {
    const d = dataOf(`${name}.lines[${i}]`, line, decimals)
    const own = each && checkAttributes(`${name}.attributes`, each(line, i))
    if (d) paths.push(`<path${attributesOf({ d, ...own })}/>`)
    i++
  }
  const group = attributesOf({
    [nameKey]: label || null,
    fill: colour,
    "fill-rule": colour === "none" ? null : "evenodd",
    stroke,
    "stroke-width": strokeWidth,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...(each || attributes === undefined ? {} : checkAttributes(`${name}.attributes`, attributes)),
  })
  return `<g${group}>${paths.join("")}</g>`
}

/**
 * Everything inside the `<svg>`, with each layer's name in the attribute `nameKey`.
 * @type {(layers: Iterable<Layer>, options: any, nameKey: string) => {parts: string[], page: PageOptions}}
 */
const markup = (layers, options, nameKey) => {
  /** @type {any} */
  const page = fill(
    "options",
    options ?? {},
    { background: "", decimals: DECIMALS, title: "", description: "" },
    ["width", "height", "unit", "margin"]
  )
  const width = checkPositive("width", page.width)
  const height = checkPositive("height", page.height)
  const decimals = checkDecimals(page.decimals)
  for (const key of ["background", "title", "description"]) checkText(key, page[key])
  if (typeof layers === "string" || typeof layers?.[Symbol.iterator] !== "function")
    throw new TypeError("layers must be a list of layers. Put a single one in a list: [{ lines }].")

  const parts = []
  if (page.title) parts.push(`<title>${escape(page.title)}</title>`)
  if (page.description) parts.push(`<desc>${escape(page.description)}</desc>`)
  if (page.background) parts.push(`<rect${attributesOf({ width, height, fill: page.background })}/>`)
  const stroke = Math.max(width, height) / 1000
  parts.push(...[...layers].map((layer, i) => layerMarkup(layer, `layers[${i}]`, nameKey, stroke, decimals)))
  return { parts, page }
}

/**
 * Draws layers into an SVG element, in place of whatever was in it, and sets its `viewBox`
 * to the page. Call it again to redraw. Each layer is a group, with its name in
 * `data-name`.
 * @param {Target} svg An `<svg>`, or anything inside one.
 * @param {Iterable<Layer>} layers The first is at the back.
 * @param {PageOptions} options
 * @returns {void}
 * @throws {TypeError} A `TypeError` when something isn't an element, a layer or a line, or an option isn't known.
 * @throws {RangeError} A `RangeError` when a size is out of range.
 */
const draw = (svg, layers, options) => {
  if (typeof svg?.setAttribute !== "function")
    throw new TypeError("draw needs an SVG element to draw into. Did your selector find one?")
  const { parts, page } = markup(layers, options, "data-name")
  // Only a whole drawing has a page. A group keeps the one it's in.
  if (svg.localName === "svg") svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  svg.innerHTML = parts.join("")
}

/**
 * Layers as a whole SVG file. Each layer is a group, with its name as its `id`, which
 * drawing software shows.
 * @param {Iterable<Layer>} layers The first is at the back.
 * @param {PageOptions} options
 * @returns {string}
 * @throws {TypeError} A `TypeError` when something isn't a layer or a line, or an option isn't known.
 * @throws {RangeError} A `RangeError` when a size is out of range.
 */
const toSVG = (layers, options) => {
  const { parts, page } = markup(layers, options, "id")
  const { width, height, unit = "" } = page
  if (!UNITS.includes(unit))
    throw new RangeError(`unit can't be "${unit}". It can be ${UNITS.filter(Boolean).join(", ")} or empty.`)
  const root = attributesOf({
    xmlns: "http://www.w3.org/2000/svg",
    width: unit ? `${width}${unit}` : null,
    height: unit ? `${height}${unit}` : null,
    viewBox: `0 0 ${width} ${height}`,
  })
  return `<svg${root}>\n${parts.join("\n")}\n</svg>\n`
}

export { draw, pathOf, toSVG }
