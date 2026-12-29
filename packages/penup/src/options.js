/** @typedef {import("./index.js").PlanOptions} PlanOptions */

const UNITS = ["mm", "cm", "in", "pt", "pc", "px", ""]

/** The steps' defaults, shared by `plan` and each step on its own. In millimetres. */
const DEFAULTS = {
  simplify: 0.02,
  dedupe: { tolerance: 0.05, minOverlap: 1 },
  join: 0.05,
  order: { rotateClosed: true },
}

/**
 * @param {string} name Used in the message.
 * @param {unknown} value
 * @param {(value: number) => boolean} [test]
 * @param {string} [need]
 * @returns {number}
 * @throws {RangeError}
 */
const checkNumber = (name, value, test = () => true, need = "a finite number") => {
  if (typeof value !== "number" || !Number.isFinite(value) || !test(value))
    throw new RangeError(`${name} must be ${need}, not ${String(value)}.`)
  return value
}

/** @type {(name: string, value: unknown) => number} */
const checkPositive = (name, value) =>
  checkNumber(name, value, (v) => v > 0, "a number above 0")

/** @type {(name: string, value: unknown) => number} */
const checkNotNegative = (name, value) =>
  checkNumber(name, value, (v) => v >= 0, "0 or more")

/** @type {(name: string, value: unknown) => string} */
const checkText = (name, value) => {
  if (typeof value !== "string") throw new TypeError(`${name} must be a string.`)
  return value
}

/** @type {(name: string, value: unknown) => [number, number]} */
const checkPoint = (name, value) => {
  if (!Array.isArray(value) || !Number.isFinite(value[0]) || !Number.isFinite(value[1]))
    throw new TypeError(`${name} must be a point, as [x, y].`)
  return [value[0], value[1]]
}

/**
 * Fills in defaults, and rejects names that aren't known, which are usually typos.
 * @template {Record<string, any>} T
 * @param {string} name
 * @param {unknown} given
 * @param {T} defaults
 * @param {string[]} [extra] Names with no default.
 * @returns {T}
 */
const fill = (name, given, defaults, extra = []) => {
  if (given === undefined) return { ...defaults }
  if (typeof given !== "object" || given === null || Array.isArray(given))
    throw new TypeError(`${name} must be an object.`)
  const known = [...Object.keys(defaults), ...extra]
  const entries = Object.entries(given).filter(([, value]) => value !== undefined)
  for (const [key] of entries) {
    if (!known.includes(key))
      throw new TypeError(`${name} has no "${key}". It can have ${known.join(", ")}.`)
  }
  return { ...defaults, ...Object.fromEntries(entries) }
}

/** @type {(name: string, given: unknown) => {tolerance: number, minOverlap: number}} */
const resolveDedupe = (name, given) => {
  const settings = fill(name, given, DEFAULTS.dedupe)
  checkPositive(`${name}.tolerance`, settings.tolerance)
  checkNotNegative(`${name}.minOverlap`, settings.minOverlap)
  return settings
}

/** @type {(name: string, value: unknown) => boolean} */
const checkFlag = (name, value) => {
  if (typeof value !== "boolean") throw new TypeError(`${name} must be true or false.`)
  return value
}

/** @type {(name: string, given: unknown) => {rotateClosed: boolean}} */
const resolveOrder = (name, given) => {
  const settings = fill(name, given, DEFAULTS.order)
  checkFlag(`${name}.rotateClosed`, settings.rotateClosed)
  return settings
}

/**
 * Fills in defaults and checks every value.
 * @param {PlanOptions} options
 */
const resolveOptions = (options) => {
  const { width, height } = options ?? {}
  checkPositive("width", width)
  checkPositive("height", height)
  const given = fill(
    "options",
    options,
    {
      width,
      height,
      unit: /** @type {NonNullable<PlanOptions["unit"]>} */ ("mm"),
      margin: /** @type {number | false} */ (0),
      simplify: /** @type {number | false} */ (DEFAULTS.simplify),
      join: /** @type {number | false} */ (DEFAULTS.join),
      home: /** @type {import("./index.js").Point} */ ([0, 0]),
    },
    ["dedupe", "order"]
  )
  const { unit, margin, simplify, join } = given
  if (!UNITS.includes(unit))
    throw new RangeError(`unit can't be "${unit}". It can be ${UNITS.filter(Boolean).join(", ")} or empty.`)
  if (margin !== false) {
    checkNotNegative("margin", margin)
    if (margin * 2 >= Math.min(width, height))
      throw new RangeError(`margin leaves no room on the page: ${margin} on each side.`)
  }
  if (simplify !== false) checkNotNegative("simplify", simplify)
  if (join !== false) checkNotNegative("join", join)
  return {
    ...given,
    home: checkPoint("home", given.home),
    dedupe: options.dedupe === false ? null : resolveDedupe("dedupe", options.dedupe),
    order: options.order === false ? null : resolveOrder("order", options.order),
  }
}

/** @typedef {ReturnType<typeof resolveOptions>} Settings Options with every default filled in. */

export {
  DEFAULTS,
  checkFlag,
  checkNotNegative,
  checkNumber,
  checkPoint,
  checkPositive,
  checkText,
  fill,
  resolveDedupe,
  resolveOptions,
}
