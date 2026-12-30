import { simplifyLine } from "@liamegan1/shared"
import { deepestOf } from "./rings.js"
import { makeTwist } from "./twist.js"

/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./rings.js").Ring} Ring
 * @typedef {import("./rings.js").Stroke} Stroke
 * @typedef {{x: number, y: number, segment: number}} Seam A place on a loop.
 * @typedef {Seam & {distance: number}} Hit
 * @typedef {[number, number, number]} Phased x, y and phase.
 * @typedef {Object} Loop
 * @property {Point[]} points
 * @property {number} ring
 * @property {Loop[]} parents
 * @property {Loop[]} children
 * @property {(x: number, y: number, limit?: number) => Hit | null} nearest
 */

// Points tested on each loop to find which loop it shrank from, and the share of them
// that counts as a real link.
const SAMPLES = 200
const MIN_SHARE = 0.05
// How far along a ring a crossing takes, in ring gaps, and at most as a share of it.
const CROSSING = 4
const MAX_CROSSING = 0.4
// How far either side to look for a flat place to cross, as a share of the loop.
const FLAT_SHARE = 0.12
// Furthest a lap may slide towards the next, in ring gaps.
const MAX_SLIDE = 4

/**
 * Finds the nearest place on a closed loop, by binning its segments into a coarse grid.
 * @param {Point[]} points
 * @param {number} cell Bin size; about the distance usually searched works best.
 * @param {number} size Of the page, on its longer side.
 * @returns {Loop["nearest"]} Gives null when nothing is closer than `limit`.
 */
const makeNearest = (points, cell, size) => {
  /** @type {Map<number, number[]>} */
  const bins = new Map()
  /** @type {(cx: number, cy: number) => number} */
  const key = (cx, cy) => cy * 65536 + cx
  let halfLength = 0
  points.forEach(([ax, ay], j) => {
    const [bx, by] = points[(j + 1) % points.length]
    halfLength = Math.max(halfLength, Math.hypot(bx - ax, by - ay) / 2)
    const k = key(Math.floor((ax + bx) / 2 / cell), Math.floor((ay + by) / 2 / cell))
    const bin = bins.get(k)
    if (bin) bin.push(j)
    else bins.set(k, [j])
  })
  const reach = Math.ceil(size / cell) + 1

  return (x, y, limit = Infinity) => {
    const cx = Math.floor(x / cell)
    const cy = Math.floor(y / cell)
    /** @type {Hit | null} */
    let best = null
    let distance = limit
    const search = (/** @type {number[]} */ bin) => {
      for (const j of bin) {
        const [ax, ay] = points[j]
        const [bx, by] = points[(j + 1) % points.length]
        const dx = bx - ax
        const dy = by - ay
        const len = dx * dx + dy * dy
        const t = len ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / len)) : 0
        const d = Math.hypot(x - ax - t * dx, y - ay - t * dy)
        if (d >= distance) continue
        distance = d
        best = { x: ax + t * dx, y: ay + t * dy, segment: j, distance: d }
      }
    }
    for (let r = 0; r <= reach && (r - 1) * cell - halfLength <= distance; r++) {
      for (let oy = -r; oy <= r; oy++) {
        // Only the border of the square is new at each radius.
        const stride = Math.abs(oy) === r ? 1 : Math.max(1, 2 * r)
        for (let ox = -r; ox <= r; ox += stride) {
          const bin = bins.get(key(cx + ox, cy + oy))
          if (bin) search(bin)
        }
      }
    }
    return best
  }
}

/**
 * Links every loop to the loops one ring out that it shrank from. Two parents means a
 * hole met the outside there; two children means the shape split.
 * @type {(rings: Ring[], size: number) => Loop[]}
 */
const linkLoops = (rings, size) => {
  /** @type {Loop[][]} */
  const levels = rings.map(({ loops, gap }, ring) =>
    loops.map((points) => ({
      points,
      ring,
      parents: [],
      children: [],
      nearest: makeNearest(points, Math.max(gap, size / 256), size),
    }))
  )
  levels.slice(1).forEach((level, i) => {
    level.forEach((loop) => {
      /** @type {Map<Loop, number>} */
      const votes = new Map()
      const step = Math.max(1, Math.floor(loop.points.length / SAMPLES))
      let samples = 0
      for (let p = 0; p < loop.points.length; p += step) {
        let limit = Infinity
        /** @type {Loop | null} */
        let parent = null
        for (const candidate of levels[i]) {
          const hit = candidate.nearest(...loop.points[p], limit)
          if (hit) [limit, parent] = [hit.distance, candidate]
        }
        if (parent) votes.set(parent, (votes.get(parent) ?? 0) + 1)
        samples++
      }
      votes.forEach((count, parent) => {
        if (count < samples * MIN_SHARE) return
        loop.parents.push(parent)
        parent.children.push(loop)
      })
    })
  })
  return levels.flat()
}

/**
 * The nearest place on a loop, which always exists without a limit.
 * @type {(loop: Loop, x: number, y: number) => Hit}
 */
const hitOn = (loop, x, y) => /** @type {Hit} */ (loop.nearest(x, y))

/** @type {(loop: Loop) => Loop | null} */
const onlyChild = ({ children }) =>
  children.length === 1 && children[0].parents.length === 1 ? children[0] : null

/**
 * The middle of a loop's flattest stretch, judged by how far apart its ends are.
 * @type {(loop: Loop) => Seam}
 */
const flattest = ({ points }) => {
  const n = points.length
  const reach = Math.max(1, Math.floor(n * FLAT_SHARE))
  let segment = 0
  let widest = -1
  for (let i = 0; i < n; i++) {
    const [ax, ay] = points[(i + n - reach) % n]
    const [bx, by] = points[(i + reach) % n]
    const width = Math.hypot(bx - ax, by - ay)
    if (width > widest) [widest, segment] = [width, i]
  }
  return { x: points[segment][0], y: points[segment][1], segment }
}

/**
 * Where to cross between each pair of loops. Working outward from the innermost keeps
 * the crossings off the ridges, which going inward would run into.
 * @type {(loops: Loop[]) => Seam[]}
 */
const seamsOf = (loops) => {
  const seams = [flattest(loops[loops.length - 1])]
  for (let i = loops.length - 2; i >= 0; i--) {
    seams.unshift(hitOn(loops[i], seams[0].x, seams[0].y))
  }
  return seams
}

/**
 * Once round a loop from its seam, crossing to the next loop over the last stretch.
 * Every lap crosses side by side, so the spacing holds there too.
 * @param {Loop} loop
 * @param {Seam} seam
 * @param {Loop | undefined} next
 * @param {Seam} nextSeam
 * @param {number} gap
 * @returns {{path: Phased[], tail: Phased[]}} `tail` is the last stretch as it would be
 *   without the crossing.
 */
const lap = ({ points, ring }, seam, next, nextSeam, gap) => {
  const { x, y, segment } = seam
  /** @type {Point[]} */
  const loop = [[x, y]]
  for (let k = 1; k <= points.length; k++) loop.push(points[(segment + k) % points.length])
  loop.push([x, y])
  if (!next) return { path: loop.map(([px, py]) => [px, py, ring]), tail: [] }

  const along = [0]
  for (let k = 1; k < loop.length; k++) {
    along.push(along[k - 1] + Math.hypot(loop[k][0] - loop[k - 1][0], loop[k][1] - loop[k - 1][1]))
  }
  const total = along[along.length - 1]
  const length = Math.min(total * MAX_CROSSING, gap * CROSSING)
  // Uneven rings can put the nearest point slightly off the next seam.
  const landing = hitOn(next, x, y)
  const offX = nextSeam.x - landing.x
  const offY = nextSeam.y - landing.y

  /** @type {Phased[]} */
  const tail = []
  /** @type {(point: Point, k: number) => Phased} */
  const cross = ([px, py], k) => {
    const t = 1 - (total - along[k]) / length
    if (t <= 0) return [px, py, ring]
    tail.push([px, py, ring])
    const u = t * t * (3 - 2 * t)
    const hit = hitOn(next, px, py)
    // A narrow point can vanish between rings, leaving the next one a long way off.
    const slide = u * Math.min(1, (gap * MAX_SLIDE) / (hit.distance || 1))
    return [
      px + (hit.x - px) * slide + offX * u,
      py + (hit.y - py) * slide + offY * u,
      ring + u,
    ]
  }
  return { path: loop.map(cross), tail }
}

/**
 * Joins rings into continuous inward spirals, one for each stretch of the shape between
 * splits. The outermost and innermost loops of each are drawn whole.
 * @param {Ring[]} rings Closed ones only.
 * @param {Grid} grid
 * @param {{twist: number, tolerance: number, splitSpiral: boolean}} settings
 * @returns {Stroke[]}
 */
const spiralStrokes = (rings, grid, { twist, tolerance, splitSpiral }) => {
  const turn = makeTwist(twist, grid)
  const deepest = deepestOf(rings)
  /** @type {Stroke[]} */
  const strokes = []
  let count = -1

  linkLoops(rings, Math.max(grid.width, grid.height)).forEach((first) => {
    const { parents } = first
    if (parents.length === 1 && onlyChild(parents[0]) === first) return
    count++

    const loops = [first]
    for (let next = onlyChild(first); next; next = onlyChild(next)) loops.push(next)
    const seams = seamsOf(loops)
    const laps = loops.map((loop, i) => {
      const { path, tail } = lap(loop, seams[i], loops[i + 1], seams[i + 1], rings[loop.ring].gap)
      // Starting with the stretch that crosses away closes the outermost loop.
      return { ring: loop.ring, points: i ? path : [...tail, ...path] }
    })

    /** @type {(points: Phased[], ring: number, depth: number, span: [number, number]) => void} */
    const add = (points, ring, depth, span) => {
      const { index, distance, gap } = rings[ring]
      strokes.push({
        kind: "spiral",
        side: "inside",
        step: index,
        distance,
        depth,
        gap,
        span,
        order: count,
        closed: false,
        points: simplifyLine(points.map(([x, y, phase]) => turn([x, y], phase)), tolerance),
      })
    }
    const start = rings[first.ring].distance
    const end = rings[loops[loops.length - 1].ring].distance
    if (splitSpiral) {
      laps.forEach(({ ring, points }) => {
        const { distance, gap } = rings[ring]
        add(points, ring, distance / deepest, [distance, Math.min(end, distance + gap)])
      })
    } else {
      const points = laps.flatMap((l) => l.points)
      add(points, first.ring, (start + end) / 2 / deepest, [start, end])
    }
  })
  return strokes
}

export { spiralStrokes }
