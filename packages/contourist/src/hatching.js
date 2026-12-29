import { simplifyLine } from "./contour.js"
import { makeSampler } from "./grid.js"
import { hash } from "./noise.js"
import { deepestOf } from "./rings.js"
import { makeTwist, phaseAt } from "./twist.js"

/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./rings.js").Ring} Ring
 * @typedef {import("./rings.js").Stroke} Stroke
 */

// Degrees of lean between the extremes at full jitter.
const LEAN_JITTER = 50

/**
 * Short strokes that start on each ring and run up the field's slope.
 * @param {Float32Array} values The same field the rings came from.
 * @param {Float32Array} walls Strokes stop where this drops below 0.
 * @param {Grid} grid
 * @param {Ring[]} rings
 * @param {import("./options.js").Terms & {twist: number, tolerance: number}} settings
 * @param {Stroke["side"]} side
 * @returns {Stroke[]}
 */
const hatchStrokes = (values, walls, grid, rings, settings, side) => {
  const { hatch, twist, tolerance } = settings
  const { cell } = grid
  const depthAt = makeSampler(values, grid)
  const wallAt = makeSampler(walls, grid)
  const turn = makeTwist(twist, grid)
  const deepest = deepestOf(rings)

  /** @type {(x: number, y: number, length: number, lean: number) => Point[]} */
  const trace = (x, y, length, lean) => {
    const cos = Math.cos(lean)
    const sin = Math.sin(lean)
    let depth = depthAt(x, y)
    const points = [turn([x, y], phaseAt(depth, settings))]
    for (let left = length; left > 0; left -= cell) {
      const gx = depthAt(x + cell, y) - depthAt(x - cell, y)
      const gy = depthAt(x, y + cell) - depthAt(x, y - cell)
      const slope = Math.hypot(gx, gy)
      if (!slope) break
      const step = Math.min(cell, left) / slope
      x += (gx * cos - gy * sin) * step
      y += (gx * sin + gy * cos) * step
      const next = depthAt(x, y)
      // Past the ridge the slope turns round, and the stroke would double back.
      if (!(next > depth) || wallAt(x, y) < -cell / 2) break
      depth = next
      points.push(turn([x, y], phaseAt(depth, settings)))
    }
    return points
  }

  return rings.flatMap(({ index, distance, gap, loops, open }, ring) => {
    /** @type {Point[][]} */
    const lines = []
    loops.forEach((loop, l) => {
      const lengths = loop.map(([x, y], j) => {
        if (open && j === loop.length - 1) return 0
        const [bx, by] = loop[(j + 1) % loop.length]
        return Math.hypot(bx - x, by - y)
      })
      const total = lengths.reduce((sum, length) => sum + length, 0)
      const count = Math.max(1, Math.round(total / hatch.spacing))
      let j = 0
      let passed = 0
      for (let k = 0; k < count; k++) {
        const random = (/** @type {number} */ channel) =>
          (hash(k, ring * 256 + l, channel) - 0.5) * hatch.jitter
        const at = ((k + 0.5 + random(1)) / count) * total
        while (j < loop.length - 1 && passed + lengths[j] < at) passed += lengths[j++]
        const t = lengths[j] ? (at - passed) / lengths[j] : 0
        const [ax, ay] = loop[j]
        const [bx, by] = loop[(j + 1) % loop.length]
        const line = trace(
          ax + (bx - ax) * t,
          ay + (by - ay) * t,
          gap * hatch.length * (1 + random(2)),
          ((hatch.angle + random(3) * LEAN_JITTER) * Math.PI) / 180
        )
        if (line.length > 1) lines.push(simplifyLine(line, tolerance))
      }
    })
    return lines.map((points, order) => ({
      kind: /** @type {const} */ ("hatching"),
      side,
      step: index,
      distance,
      depth: distance / deepest,
      gap,
      span: /** @type {[number, number]} */ ([distance, distance]),
      order,
      closed: false,
      points,
    }))
  })
}

export { hatchStrokes }
