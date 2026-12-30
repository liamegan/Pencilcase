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

/** @type {(name: string, value: unknown, choices: string[]) => void} */
const checkChoice = (name, value, choices) => {
  if (!choices.includes(/** @type {any} */ (value)))
    throw new RangeError(`${name} must be ${choices.map((c) => `"${c}"`).join(" or ")}, not ${String(value)}.`)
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

export { checkChoice, checkNumber, checkPositive, fill }
