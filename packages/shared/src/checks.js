import { isPoint } from "./lines.js"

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

/** @type {(name: string, value: unknown, choices: string[]) => void} */
const checkChoice = (name, value, choices) => {
  if (!choices.includes(/** @type {any} */ (value)))
    throw new RangeError(`${name} must be ${choices.map((c) => `"${c}"`).join(" or ")}, not ${String(value)}.`)
}

/** @type {(name: string, value: unknown) => string} */
const checkText = (name, value) => {
  if (typeof value !== "string") throw new TypeError(`${name} must be a string.`)
  return value
}

/** @type {(name: string, value: unknown) => boolean} */
const checkFlag = (name, value) => {
  if (typeof value !== "boolean") throw new TypeError(`${name} must be true or false.`)
  return value
}

/** @type {(name: string, value: unknown) => [number, number]} */
const checkPoint = (name, value) => {
  if (!isPoint(value)) throw new TypeError(`${name} must be a point, as [x, y].`)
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

export {
  checkBetween,
  checkChoice,
  checkFlag,
  checkNotNegative,
  checkNumber,
  checkPoint,
  checkPositive,
  checkText,
  checkWhole,
  fill,
}
