/** @type {Record<string, string>} */
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }

/** @type {(value: unknown) => string} */
const escape = (value) => String(value).replace(/[&<>"]/g, (c) => ESCAPES[c])

/**
 * Attributes for a tag, each with a space before it. Null and undefined ones are left out.
 * @type {(attributes: Record<string, string | number | null | undefined>) => string}
 */
const attributesOf = (attributes) =>
  Object.entries(attributes)
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([name, value]) => ` ${name}="${escape(value)}"`)
    .join("")

/**
 * SVG path data for a line.
 * @type {(line: {points: ReadonlyArray<readonly number[]>, closed: boolean}, decimals: number) => string}
 */
const pathOf = ({ points, closed }, decimals) => {
  // Adding 0 turns -0 into 0.
  /** @type {(v: number) => number} */
  const n = (v) => Number(v.toFixed(decimals)) + 0
  return `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}${closed ? "Z" : ""}`
}

export { attributesOf, escape, pathOf }
