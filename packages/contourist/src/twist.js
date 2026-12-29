/**
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./options.js").Steps} Steps
 */

/**
 * How many steps in a distance is, counting the outline as 0. Fractional between steps.
 * @param {number} distance Page units.
 * @param {Steps} steps
 */
const phaseAt = (distance, { spacing, growth, maxSteps }) => {
  if (growth === 1) return distance / spacing
  // Inverts the geometric series; shrinking gaps never reach past a certain depth.
  const inner = 1 + (distance * (growth - 1)) / spacing
  return inner > 0 ? Math.min(maxSteps, Math.log(inner) / Math.log(growth)) : maxSteps
}

/**
 * Turns a point about the page's centre, by its phase.
 * @typedef {(point: Point, phase: number) => Point} Turn
 */

/**
 * @param {number} twist Degrees each step turns past the last.
 * @param {{width: number, height: number}} page
 * @returns {Turn}
 */
const makeTwist = (twist, { width, height }) => {
  if (!twist) return (point) => point
  const cx = width / 2
  const cy = height / 2
  return ([x, y], phase) => {
    const angle = (phase * twist * Math.PI) / 180
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const dx = x - cx
    const dy = y - cy
    return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]
  }
}

export { makeTwist, phaseAt }
