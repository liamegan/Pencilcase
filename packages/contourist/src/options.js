import { pens } from "./pens.js"

/** @typedef {import("./index.js").TraceOptions} TraceOptions */
/** @typedef {import("./index.js").LineKind} LineKind */

/**
 * @typedef {Object} Steps How far apart lines are.
 * @property {number} spacing
 * @property {number} growth
 * @property {number} maxSteps
 */
/** @typedef {{spacing: number, length: number, angle: number, jitter: number}} Hatch */
/** @typedef {Steps & {draw: LineKind[], hatch: Hatch}} Terms What one side of the outline is drawn by. */

/** @type {LineKind[]} */
const KINDS = ["rings", "spiral", "hatching", "skeleton", "outline"]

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
const checkPositive = (name, value) => checkNumber(name, value, (v) => v > 0, "a number above 0")

/** @type {(name: string, value: unknown) => number} */
const checkNotNegative = (name, value) => checkNumber(name, value, (v) => v >= 0, "0 or more")

/** @type {(name: string, value: unknown, min?: number, max?: number) => number} */
const checkBetween = (name, value, min = 0, max = 1) =>
  checkNumber(name, value, (v) => v >= min && v <= max, `from ${min} to ${max}`)

/** @type {(name: string, value: unknown, min: number) => number} */
const checkWhole = (name, value, min) =>
  checkNumber(name, value, (v) => v >= min && Number.isInteger(v), `a whole number, ${min} or more`)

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

/** @type {(name: string, value: any) => LineKind[]} */
const checkKinds = (name, value) => {
  const list = typeof value === "string" ? [value] : value
  if (!Array.isArray(list)) throw new TypeError(`${name} must be a list.`)
  for (const kind of list) {
    if (!KINDS.includes(kind))
      throw new RangeError(`${name} can't include "${kind}". It can have ${KINDS.join(", ")}.`)
  }
  return list
}

/** @type {(prefix: string, terms: Steps) => void} */
const checkSteps = (prefix, { spacing, growth, maxSteps }) => {
  checkPositive(`${prefix}spacing`, spacing)
  checkPositive(`${prefix}growth`, growth)
  checkWhole(`${prefix}maxSteps`, maxSteps, 1)
}

/** @type {(name: string, given: unknown, defaults: Hatch) => Hatch} */
const resolveHatch = (name, given, defaults) => {
  const hatch = fill(name, given, defaults)
  checkPositive(`${name}.spacing`, hatch.spacing)
  checkPositive(`${name}.length`, hatch.length)
  checkNumber(`${name}.angle`, hatch.angle, (v) => Math.abs(v) < Math.PI / 2, "between -π/2 and π/2")
  checkBetween(`${name}.jitter`, hatch.jitter)
  return hatch
}

/**
 * Fills in defaults and checks every value. Defaults for lengths follow the page's size
 * and the spacing, so they suit any unit.
 * @param {TraceOptions} options
 */
const resolveOptions = (options) => {
  const { width, height } = options ?? {}
  checkPositive("width", width)
  checkPositive("height", height)
  const longer = Math.max(width, height)
  const top = fill(
    "options",
    options,
    {
      width,
      height,
      resolution: 512,
      spacing: Math.min(width, height) / 40,
      growth: 1,
      maxSteps: 500,
      draw: /** @type {any} */ (["rings"]),
      from: /** @type {any} */ ("outline"),
      smooth: 0,
      twist: 0,
      prune: longer / 50,
      splitSpiral: false,
      buildUp: 1,
      seed: 1,
    },
    ["tolerance", "obstacle", "outside", "noise", "hatch", "length", "wobble", "gaps"]
  )
  const given = options
  const { spacing, growth, maxSteps } = top
  checkWhole("resolution", top.resolution, 16)
  const cell = longer / top.resolution
  const tolerance = checkNotNegative("tolerance", given.tolerance ?? cell * 0.08)
  checkSteps("", top)
  const draw = checkKinds("draw", top.draw)
  checkBetween("smooth", top.smooth, 0, 0.7)
  checkNumber("twist", top.twist)
  checkNotNegative("prune", top.prune)
  checkPositive("buildUp", top.buildUp)
  checkWhole("seed", top.seed, 0)

  const hatch = resolveHatch("hatch", given.hatch, {
    spacing: spacing * 0.6,
    length: 0.8,
    angle: 0,
    jitter: 0.3,
  })

  let sides = null
  if (top.from !== "outline") {
    if (typeof top.from !== "object")
      throw new TypeError(`from must be "outline" or an object with a facing, not ${String(top.from)}.`)
    sides = fill("from", top.from, { facing: 0, spread: Math.PI / 3, obstacle: false, stopAtWalls: true })
    checkNumber("from.facing", sides.facing)
    checkNumber("from.spread", sides.spread, (v) => v >= 0 && v <= Math.PI, "from 0 to π")
    if (draw.includes("spiral"))
      throw new RangeError(`A spiral needs closed rings to join, so it only works with from: "outline".`)
    if (top.smooth) throw new RangeError(`smooth only works with from: "outline".`)
  }

  let outside = null
  if (given.outside !== undefined) {
    if (!sides || sides.stopAtWalls)
      throw new RangeError("outside needs lines that leave the shape: set from.stopAtWalls to false.")
    const terms = fill("outside", given.outside, {
      draw: /** @type {any} */ (["rings"]),
      spacing,
      growth,
      maxSteps,
    }, ["hatch"])
    checkSteps("outside.", terms)
    const kinds = checkKinds("outside.draw", terms.draw)
    const wrong = kinds.find((kind) => kind !== "rings" && kind !== "hatching")
    if (wrong) throw new RangeError(`outside.draw can only have rings and hatching, not ${wrong}.`)
    outside = {
      ...terms,
      draw: kinds,
      hatch: resolveHatch("outside.hatch", /** @type {any} */ (given.outside).hatch, hatch),
    }
  }

  const noise = fill("noise", given.noise, {
    strength: given.noise ? 0.5 : 0,
    size: longer * 0.18,
  })
  checkBetween("noise.strength", noise.strength, 0, 0.95)
  checkPositive("noise.size", noise.size)

  const length = fill("length", given.length, { start: 1, end: 1, from: 0.5, vary: 0 })
  for (const [key, value] of Object.entries(length)) checkBetween(`length.${key}`, value)

  const wobble = fill("wobble", given.wobble, {
    start: 0,
    end: given.wobble ? spacing / 2 : 0,
    size: spacing * 2,
    vary: 0.3,
  })
  checkNotNegative("wobble.start", wobble.start)
  checkNotNegative("wobble.end", wobble.end)
  checkPositive("wobble.size", wobble.size)
  checkBetween("wobble.vary", wobble.vary)

  const gaps = fill("gaps", given.gaps, {
    pen: pens.drift,
    start: 0,
    end: given.gaps ? 0.5 : 0,
    size: spacing * 2,
    sample: cell * 0.75,
    minStroke: cell,
  })
  if (typeof gaps.pen !== "function") throw new TypeError("gaps.pen must be a function.")
  checkBetween("gaps.start", gaps.start)
  checkBetween("gaps.end", gaps.end)
  checkPositive("gaps.size", gaps.size)
  checkPositive("gaps.sample", gaps.sample)
  checkNotNegative("gaps.minStroke", gaps.minStroke)

  return {
    ...top,
    draw,
    tolerance,
    hatch,
    sides,
    outside,
    noise,
    length,
    wobble,
    gaps,
    obstacle: given.obstacle ?? null,
  }
}

/** @typedef {ReturnType<typeof resolveOptions>} Settings Options with every default filled in. */

export { checkBetween, checkNotNegative, checkNumber, checkPositive, checkWhole, fill, resolveOptions }
