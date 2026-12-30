import { segmentDistanceSq, simplifyLine } from "@liamegan1/shared"
import { chain } from "./contour.js"
import { makeSampler } from "./grid.js"
import { makeTwist, phaseAt } from "./twist.js"

/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./grid.js").Point} Point
 * @typedef {import("./options.js").Steps & {prune: number, twist: number, tolerance: number}} Settings
 * @typedef {(a: number, b: number) => number} Crossing How far along from sample `a` to its
 *   neighbour `b` the ridge passes, 0..1, or -1.
 */

// Loose ends of ridge shorter than this many samples are specks.
const MIN_RIDGE = 6
// Least pruning that hides the grid's own corners, in samples.
const MIN_PRUNE = 1.5
// How sharply waves must meet to leave a seam, from 0 to 2 (head-on), and how much full
// pruning adds to that.
const MIN_TURN = 0.3
const PRUNE_TURN = 1.5
// What counts as full pruning, as a share of the page.
const FULL_PRUNE = 0.3

/**
 * Which loop each outline segment is on, and how far along it.
 * @type {(segments: import("./contour.js").Segments) => {loop: Int32Array, along: Float64Array, totals: number[]}}
 */
const measureOutline = ({ coords, from, to }) => {
  const loop = new Int32Array(from.length)
  const along = new Float64Array(from.length)
  const totals = chain({ from, to }).map((segments, l) => {
    let total = 0
    segments.forEach((s) => {
      loop[s] = l
      along[s] = total
      total += Math.hypot(coords[s * 4 + 2] - coords[s * 4], coords[s * 4 + 3] - coords[s * 4 + 1])
    })
    return total
  })
  return { loop, along, totals }
}

/**
 * Follows a graph's edges into lines that break only at ends and junctions.
 * @type {(links: Map<number, number[]>) => number[][]}
 */
const traceGraph = (links) => {
  /** @type {number[][]} */
  const lines = []
  const from = (/** @type {number} */ id) => /** @type {number[]} */ (links.get(id))
  /** @type {(a: number, b: number) => void} */
  const take = (a, b) => {
    from(a).splice(from(a).indexOf(b), 1)
    from(b).splice(from(b).indexOf(a), 1)
  }
  /** @type {(start: number, isStop: (id: number) => boolean) => void} */
  const follow = (start, isStop) => {
    const line = [start]
    let at = start
    do {
      const next = from(at)[0]
      take(at, next)
      line.push(next)
      at = next
    } while (!isStop(at) && from(at).length)
    lines.push(line)
  }
  const stops = new Set([...links.keys()].filter((id) => from(id).length !== 2))
  stops.forEach((id) => {
    while (from(id).length) follow(id, (at) => stops.has(at))
  })
  // Whatever is left has no ends: closed rings, such as around a hole.
  links.forEach((neighbours, id) => {
    if (neighbours.length) follow(id, (at) => at === id)
  })
  return lines
}

/**
 * The ridge that rings collapse onto. Neighbouring samples on either side of it are
 * nearest to parts of the outline that are far apart, which is how it's found.
 * @param {import("./distance.js").Field} field Undeformed: a smoothed or noisy field no
 *   longer knows its nearest edges.
 * @param {Float32Array} deformed Used to twist the ridge along with the rings.
 * @param {Grid} grid
 * @param {Settings} settings Higher `prune` trims the branches into minor corners.
 * @returns {Point[][]} Closed lines repeat their first point.
 */
const skeletonLines = (field, deformed, grid, settings) => {
  if (!field.max) return []
  const { values, nearest, segments } = field
  const { coords } = segments
  const { loop, along, totals } = measureOutline(segments)
  const { cols, cell } = grid
  const threshold = Math.max(settings.prune / cell, MIN_PRUNE)

  /** @type {(i: number, s: number) => number} */
  const distance = (i, s) =>
    Math.sqrt(
      segmentDistanceSq(
        i % cols, Math.floor(i / cols),
        coords[s * 4], coords[s * 4 + 1], coords[s * 4 + 2], coords[s * 4 + 3]
      )
    )
  /** @type {Crossing} */
  const crossing = (a, b) => {
    const sa = nearest[a]
    const sb = nearest[b]
    if (sa === sb) return -1
    if (loop[sa] === loop[sb]) {
      const way = Math.abs(along[sa] - along[sb])
      const across = Math.hypot(coords[sa * 4] - coords[sb * 4], coords[sa * 4 + 1] - coords[sb * 4 + 1])
      if (Math.min(way, totals[loop[sa]] - way) - across < threshold) return -1
    }
    // The ridge is where both edges are equally far.
    const ga = distance(a, sb) - distance(a, sa)
    const gb = distance(b, sa) - distance(b, sb)
    return ga + gb > 0 ? ga / (ga + gb) : 0.5
  }
  return ridgeLines(crossing, values, deformed, grid, settings)
}

/**
 * The seams where waves meet head-on or fold together, such as behind an obstacle.
 * Neighbouring samples there are being crossed in converging directions.
 * @param {import("./wave.js").Wave} wave Undeformed.
 * @param {Float32Array} deformed Used to twist the seams along with the rings.
 * @param {Grid} grid
 * @param {Settings} settings Higher `prune` drops the gentler seams.
 * @returns {Point[][]}
 */
const seamLines = (wave, deformed, grid, settings) => {
  const { values, walls, dirX, dirY, max } = wave
  if (!max) return []
  const full = Math.max(grid.width, grid.height) * FULL_PRUNE
  const threshold = MIN_TURN + PRUNE_TURN * Math.min(1, settings.prune / full)
  /** @type {Crossing} */
  const crossing = (a, b) => {
    if (values[a] === Infinity || values[b] === Infinity) return -1
    const dir = b === a + 1 ? dirX : dirY
    // Diverging directions are a wave fanning out round a corner, not a seam.
    const turn = dir[a] - dir[b]
    if (turn <= 0 || Math.hypot(dirX[a] - dirX[b], dirY[a] - dirY[b]) < threshold) return -1
    // Where the two waves, each carried on in a straight line, arrive together.
    return Math.min(1, Math.max(0, (values[b] - dir[b] - values[a]) / turn))
  }
  return ridgeLines(crossing, walls, deformed, grid, settings)
}

/**
 * Traces a ridge through a grid.
 * @type {(crossing: Crossing, values: Float32Array, deformed: Float32Array, grid: Grid, settings: Settings) => Point[][]}
 */
const ridgeLines = (crossing, values, deformed, grid, settings) => {
  const { cols, rows, cell } = grid
  /** @type {Map<number, Point>} */
  const points = new Map()
  const point = (/** @type {number} */ id) => /** @type {Point} */ (points.get(id))
  /**
   * Id of the ridge's crossing between two neighbouring samples, or -1.
   * @type {(a: number, b: number, id: number) => number}
   */
  const cross = (a, b, id) => {
    if (points.has(id)) return id
    if (values[a] <= 0 || values[b] <= 0) return -1
    const t = crossing(a, b)
    if (t < 0) return -1
    const x = a % cols
    const y = Math.floor(a / cols)
    points.set(id, b === a + 1 ? [x + t, y] : [x, y + t])
    return id
  }

  /** @type {Map<number, number[]>} */
  const links = new Map()
  /** @type {(a: number, b: number) => void} */
  const link = (a, b) => {
    links.set(a, [...(links.get(a) ?? []), b])
    links.set(b, [...(links.get(b) ?? []), a])
  }
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols - 1; x++) {
      const i = y * cols + x
      if (values[i] <= 0) continue
      const ids = [
        cross(i, i + 1, i * 2),
        cross(i + 1, i + 1 + cols, (i + 1) * 2 + 1),
        cross(i + cols, i + cols + 1, (i + cols) * 2),
        cross(i, i + cols, i * 2 + 1),
      ].filter((id) => id >= 0)
      if (ids.length === 2) link(ids[0], ids[1])
      if (ids.length < 3) continue
      const centre = -1 - i
      const mean = (/** @type {0 | 1} */ axis) =>
        ids.reduce((sum, id) => sum + point(id)[axis], 0) / ids.length
      points.set(centre, [mean(0), mean(1)])
      ids.forEach((id) => link(centre, id))
    }
  }

  const depthAt = makeSampler(deformed, grid)
  const turn = makeTwist(settings.twist, grid)
  const loose = new Set([...links.keys()].filter((id) => links.get(id)?.length === 1))
  const isSpeck = (/** @type {number[]} */ ids) =>
    ids.length < MIN_RIDGE && (loose.has(ids[0]) || loose.has(ids[ids.length - 1]))
  return traceGraph(links)
    .filter((ids) => !isSpeck(ids))
    .map((ids) => {
      const line = ids.map((id) => {
        const [x, y] = point(id)
        /** @type {Point} */
        const p = [(x + 0.5) * cell, (y + 0.5) * cell]
        return turn(p, phaseAt(depthAt(...p), settings))
      })
      return simplifyLine(line, settings.tolerance)
    })
}

export { seamLines, skeletonLines }
