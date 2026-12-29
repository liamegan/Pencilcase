import { chain } from "./contour.js"
import { distanceField, nearestSegments } from "./distance.js"

/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./contour.js").Segments} Segments
 * @typedef {import("./distance.js").Field} Field
 * @typedef {{facing: number, spread: number, obstacle: boolean}} Sides
 * @typedef {Object} Wave How far lines have travelled from some sides of a shape.
 * @property {Float32Array} values In samples, Infinity where they never arrive.
 * @property {number} max
 * @property {Point[][]} sources The sides, as lines in grid indices.
 * @property {Float32Array} dirX Direction of travel.
 * @property {Float32Array} dirY Direction of travel.
 * @property {Float32Array} walls Lines should only be drawn where this is positive.
 */

// Segments either side to judge which way the outline faces.
const NORMAL_REACH = 3
// Cosine of the bend that ends a side at a corner, about 35 degrees.
const MAX_BEND = 0.82
// Shortest run of segments that counts as a side.
const MIN_RUN = 4
// How far a line of sight may clip into a wall, in samples.
const GRAZE = 0.75
const MAX_SWEEPS = 40
// Gap left at the page's edge when lines run past the shape, in samples.
const PAGE_INSET = 3
// Gap left beside a chosen side once lines can reach its back, in samples. Above the
// square root of 2, or lines from either side of it get joined up.
const SIDE_GAP = 1.45

/**
 * Picks the stretches of outline that send out waves.
 * @param {Segments} segments
 * @param {Grid} grid
 * @param {Float32Array | null} obstacle
 * @param {Sides} sides
 * @returns {{picked: Uint8Array, forward: Float32Array, tips: Uint8Array, sources: Point[][]}}
 *   Per segment: a flag, an x, y direction into the shape, and which of its ends are loose
 *   (1 the start, 2 the end). Then the stretches as lines in grid indices.
 */
const pickSides = (segments, { cols }, obstacle, { facing, spread, obstacle: obstacleSends }) => {
  const { coords, cells } = segments
  const angle = (facing * Math.PI) / 180
  const aimX = Math.sin(angle)
  const aimY = -Math.cos(angle)
  const least = Math.cos((spread * Math.PI) / 180) - 1e-6
  const picked = new Uint8Array(cells.length)
  const forward = new Float32Array(cells.length * 2)
  const tips = new Uint8Array(cells.length)
  /** @type {Point[][]} */
  const sources = []

  const onObstacle = (/** @type {number} */ s) => {
    if (!obstacle) return false
    const x = cells[s] % (cols - 1)
    const i = ((cells[s] - x) / (cols - 1)) * cols + x
    // Below half, as rounding can leave an edge cell just short of it.
    return Math.max(obstacle[i], obstacle[i + 1], obstacle[i + cols], obstacle[i + cols + 1]) > 0.25
  }

  chain(segments).forEach((loop) => {
    const count = loop.length
    const start = (/** @type {number} */ k) => loop[(k + count) % count] * 4
    /** @type {(from: number, to: number) => Point} */
    const direction = (from, to) => {
      const dx = coords[start(to)] - coords[start(from)]
      const dy = coords[start(to) + 1] - coords[start(from) + 1]
      const length = Math.hypot(dx, dy) || 1
      return [dx / length, dy / length]
    }
    // Judging by a stretch lets a run spill a few segments round a corner, which would
    // send waves out from the wrong side.
    const trim = (/** @type {number[]} */ run) => {
      const reach = NORMAL_REACH + 1
      if (run.length < reach * 4) return run
      const turned = (/** @type {number} */ k, /** @type {Point} */ [x, y]) => {
        const [dx, dy] = direction(k, k + 1)
        return dx * x + dy * y < MAX_BEND
      }
      const head = direction(run[reach], run[reach * 2])
      const tail = direction(run[run.length - reach * 2], run[run.length - reach])
      let from = 0
      let to = run.length
      while (from < reach && turned(run[from], head)) from++
      while (to > run.length - reach && turned(run[to - 1], tail)) to--
      return run.slice(from, to)
    }
    const wanted = loop.map((s, k) => {
      if (onObstacle(s)) return obstacleSends
      // Single segments are too short to give a steady direction.
      const [dx, dy] = direction(k - NORMAL_REACH, k + NORMAL_REACH + 1)
      return dx * aimY - dy * aimX >= least
    })

    /**
     * Marks segment `k`, taking its direction from around `at`.
     * @type {(k: number, at: number) => void}
     */
    const pick = (k, at) => {
      const s = loop[k % count]
      const [dx, dy] = direction(at - NORMAL_REACH, at + NORMAL_REACH + 1)
      picked[s] = 1
      forward[s * 2] = dy
      forward[s * 2 + 1] = -dx
    }
    /** @type {(k: number) => Point} */
    const point = (k) => [coords[start(k)], coords[start(k) + 1]]
    const gap = wanted.indexOf(false)
    if (gap < 0) {
      loop.forEach((_, k) => pick(k, k))
      sources.push([...loop.map((_, k) => point(k)), point(0)])
      return
    }
    // Starting from a gap means no run wraps past the end.
    /** @type {number[]} */
    let run = []
    for (let k = gap + 1; k <= gap + count; k++) {
      if (wanted[k % count]) {
        run.push(k)
        continue
      }
      const side = trim(run)
      if (side.length >= MIN_RUN) {
        // Near its ends, a side's direction would take in what's round the corner.
        const first = side[0] + NORMAL_REACH
        const end = side[side.length - 1]
        const last = end - NORMAL_REACH
        const middle = Math.round((first + last) / 2)
        side.forEach((k) =>
          pick(k, first < last ? Math.min(last, Math.max(first, k)) : middle)
        )
        tips[loop[side[0] % count]] |= 1
        tips[loop[end % count]] |= 2
        sources.push([...side, end + 1].map(point))
      }
      run = []
    }
  })
  return { picked, forward, tips, sources }
}

/**
 * Whether a straight line stays inside the shape, stepping by the distance to a wall.
 * @type {(walls: Float32Array, cols: number, ax: number, ay: number, bx: number, by: number) => boolean}
 */
const canSee = (walls, cols, ax, ay, bx, by) => {
  const length = Math.hypot(bx - ax, by - ay)
  for (let t = 0; t < length; ) {
    const x = Math.round(ax + ((bx - ax) * t) / length)
    const y = Math.round(ay + ((by - ay) * t) / length)
    const d = walls[y * cols + x]
    if (d < -GRAZE) return false
    t += Math.max(GRAZE, Math.abs(d) - GRAZE)
  }
  return true
}

/**
 * Flags the steps between samples that would cross a chosen side.
 * @param {Float32Array} inside
 * @param {number[]} cells
 * @param {Grid} grid
 * @returns {Uint8Array} Per sample: 1 if the step right is blocked, 2 if the step down is.
 */
const blockSteps = (inside, cells, { cols }) => {
  const blocked = new Uint8Array(inside.length)
  /** @type {(a: number, b: number, flag: number) => void} */
  const check = (a, b, flag) => {
    if (inside[a] > 0 !== inside[b] > 0) blocked[a] |= flag
  }
  cells.forEach((cell) => {
    const x = cell % (cols - 1)
    const i = ((cell - x) / (cols - 1)) * cols + x
    check(i, i + 1, 1)
    check(i + cols, i + cols + 1, 1)
    check(i, i + cols, 2)
    check(i + 1, i + cols + 1, 2)
  })
  return blocked
}

/** @typedef {(i: number) => number} Step */

/**
 * The values left, right, above and below a sample, Infinity across a blocked step.
 * @type {(u: Float32Array, blocked: Uint8Array | null, cols: number) => {left: Step, right: Step, up: Step, down: Step}}
 */
const makeNeighbours = (u, blocked, cols) => ({
  left: (i) => (blocked && blocked[i - 1] & 1 ? Infinity : u[i - 1]),
  right: (i) => (blocked && blocked[i] & 1 ? Infinity : u[i + 1]),
  up: (i) => (blocked && blocked[i - cols] & 2 ? Infinity : u[i - cols]),
  down: (i) => (blocked && blocked[i] & 2 ? Infinity : u[i + cols]),
})

/**
 * Fills in what the sources can't see: fast sweeping, so waves bend round corners.
 * @type {(u: Float32Array, hidden: number[], cols: number, near: ReturnType<typeof makeNeighbours>) => void}
 */
const sweep = (u, hidden, cols, { left, right, up, down }) => {
  const byRow = hidden
  const mirrored = [...hidden].sort((a, b) => {
    const ya = Math.floor(a / cols)
    const yb = Math.floor(b / cols)
    return ya - yb || b - a
  })
  const relax = (/** @type {number} */ i) => {
    const a = Math.min(left(i), right(i))
    const b = Math.min(up(i), down(i))
    const low = Math.min(a, b)
    if (low === Infinity) return 0
    const apart = Math.abs(a - b)
    const next = apart >= 1 ? low + 1 : (a + b + Math.sqrt(2 - apart * apart)) / 2
    if (next >= u[i]) return 0
    const change = u[i] - next
    u[i] = next
    return change
  }
  for (let round = 0; round < MAX_SWEEPS; round++) {
    let change = 0
    for (const order of [byRow, mirrored]) {
      for (let k = 0; k < order.length; k++) change = Math.max(change, relax(order[k]))
      for (let k = order.length - 1; k >= 0; k--) change = Math.max(change, relax(order[k]))
    }
    if (change < 1e-3) break
  }
}

/**
 * Continues the wave a few samples into the walls, so contours can be cut at the edge.
 * @type {(u: Float32Array, grid: Grid) => void}
 */
const extend = (u, { cols, rows }) => {
  for (let layer = 0; layer < 3; layer++) {
    const added = []
    for (let y = 2; y < rows - 2; y++) {
      for (let x = 2; x < cols - 2; x++) {
        const i = y * cols + x
        if (u[i] !== Infinity) continue
        let sum = 0
        let count = 0
        for (let oy = -cols; oy <= cols; oy += cols) {
          for (let ox = -1; ox <= 1; ox++) {
            const near = u[i + oy + ox]
            if (near === Infinity) continue
            const far = u[i + 2 * (oy + ox)]
            sum += far === Infinity ? near : 2 * near - far
            count++
          }
        }
        if (count) added.push([i, sum / count])
      }
    }
    added.forEach(([i, value]) => (u[i] = value))
  }
}

/**
 * The page as an open space, with only the obstacle in the way.
 * @param {Grid} grid
 * @param {Float32Array | null} obstacle Its coverage, 0..1.
 * @returns {Float32Array} Signed distance to the page's edge or the obstacle.
 */
const openPage = (grid, obstacle) => {
  const { cols, rows } = grid
  const coverage = new Float32Array(cols * rows)
  for (let y = PAGE_INSET; y < rows - PAGE_INSET; y++) {
    for (let x = PAGE_INSET; x < cols - PAGE_INSET; x++) {
      const i = y * cols + x
      coverage[i] = obstacle ? 1 - obstacle[i] : 1
    }
  }
  return distanceField(coverage, grid).values
}

/**
 * How far a wave from some sides of a shape has travelled at every point. It stays inside
 * the shape, or given an open page, crosses it with only the chosen sides and obstacle in
 * the way, bending round their ends. Exact wherever the nearest source is in plain sight.
 * @param {Field} field The shape, with any obstacle already cut out of it.
 * @param {Grid} grid
 * @param {Float32Array | null} obstacle The obstacle's own coverage, 0..1.
 * @param {Float32Array | null} open From `openPage`, to ignore the shape's walls.
 * @param {Sides} sides
 * @returns {Wave}
 */
const waveField = (field, grid, obstacle, open, sides) => {
  const { cols } = grid
  const count = field.values.length
  const values = new Float32Array(count).fill(Infinity)
  const dirX = new Float32Array(count)
  const dirY = new Float32Array(count)
  /** @type {Wave} */
  const empty = { values, max: 0, sources: [], dirX, dirY, walls: field.values }
  if (!field.max) return empty
  const { picked, forward, tips, sources } = pickSides(field.segments, grid, obstacle, sides)
  if (!sources.length) return empty

  /** @type {number[]} */
  const coords = []
  /** @type {number[]} */
  const cells = []
  /** @type {number[]} */
  const ahead = []
  /** @type {number[]} */
  const loose = []
  picked.forEach((on, s) => {
    if (!on) return
    coords.push(...field.segments.coords.slice(s * 4, s * 4 + 4))
    cells.push(field.segments.cells[s])
    ahead.push(forward[s * 2], forward[s * 2 + 1])
    loose.push(tips[s])
  })
  const { nearest, best } = nearestSegments({ coords, cells }, grid)

  const space = open ?? field.values
  const walls = open ? new Float32Array(count) : field.values
  /** @type {number[]} */
  const hidden = []
  for (let i = 0; i < space.length; i++) {
    if (open) walls[i] = space[i]
    if (space[i] <= 0) continue
    const x = i % cols
    const y = (i - x) / cols
    const s = nearest[i] * 4
    const dx = coords[s + 2] - coords[s]
    const dy = coords[s + 3] - coords[s + 1]
    const len = dx * dx + dy * dy
    const along = len ? ((x - coords[s]) * dx + (y - coords[s + 1]) * dy) / len : 0
    const t = Math.min(1, Math.max(0, along))
    const fx = coords[s] + t * dx
    const fy = coords[s + 1] + t * dy
    const d = Math.sqrt(best[i])
    let behind = false
    if (open) {
      walls[i] = Math.min(space[i], d - SIDE_GAP)
      const k = nearest[i]
      const atTip = (t === 0 && loose[k] & 1) || (t === 1 && loose[k] & 2)
      const front = (x - fx) * ahead[k * 2] + (y - fy) * ahead[k * 2 + 1]
      // Right beside a side its direction is too coarse, but the shape itself is exact.
      behind = d < 2 ? field.values[i] <= 0 : !atTip && front < 0
    }
    if (behind || !canSee(space, cols, x, y, fx, fy)) {
      hidden.push(i)
      continue
    }
    values[i] = d
    dirX[i] = d ? (x - fx) / d : 0
    dirY[i] = d ? (y - fy) / d : 0
  }

  const steps = makeNeighbours(values, open && blockSteps(field.values, cells, grid), cols)
  sweep(values, hidden, cols, steps)
  for (const i of hidden) {
    if (values[i] === Infinity) continue
    const [left, right] = [steps.left(i), steps.right(i)]
    const [up, down] = [steps.up(i), steps.down(i)]
    const gx = Math.max(0, values[i] - Math.min(left, right))
    const gy = Math.max(0, values[i] - Math.min(up, down))
    const length = Math.hypot(gx, gy) || 1
    dirX[i] = ((left < right ? 1 : -1) * gx) / length
    dirY[i] = ((up < down ? 1 : -1) * gy) / length
  }
  if (open) {
    // Space sealed off by chosen sides, such as outside a shape chosen all the way round.
    for (const i of hidden) if (values[i] === Infinity) walls[i] = -1
  }

  let max = 0
  for (let i = 0; i < values.length; i++) {
    if (walls[i] > 0 && values[i] !== Infinity && values[i] > max) max = values[i]
  }
  extend(values, grid)
  return { values, max, sources, dirX, dirY, walls }
}

export { openPage, waveField }
