import { checkFlag, checkNotNegative, checkPoint, checkPositive, fill } from "@liamegan1/shared"

/** @typedef {import("./index.js").PlanOptions} PlanOptions */

const UNITS = ["mm", "cm", "in", "pt", "pc", "px", ""]

/** The steps' defaults, shared by `plan` and each step on its own. In millimetres. */
const DEFAULTS = {
  simplify: 0.02,
  dedupe: { tolerance: 0.05, minOverlap: 1 },
  join: 0.05,
  order: { rotateClosed: true },
}

/** @type {(name: string, given: unknown) => {tolerance: number, minOverlap: number}} */
const resolveDedupe = (name, given) => {
  const settings = fill(name, given, DEFAULTS.dedupe)
  checkPositive(`${name}.tolerance`, settings.tolerance)
  checkNotNegative(`${name}.minOverlap`, settings.minOverlap)
  return settings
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

export { DEFAULTS, resolveDedupe, resolveOptions }
