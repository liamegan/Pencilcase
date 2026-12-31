import {
  checkFlag,
  checkNotNegative,
  checkNumber,
  checkPositive,
  edgeDistance,
  Edges,
  fill,
  readLines,
  readShape,
} from "@liamegan1/shared"
import { randomFrom, visitSpots } from "./random.js"

/**
 * @typedef {import("./index.js").Motif} MotifInput
 * @typedef {import("./index.js").PackMotifsOptions} PackMotifsOptions
 * @typedef {import("./index.js").Placement} Placement
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {Array<[number, number]>} Loop
 * @typedef {(x: number, y: number) => number} Field How far a point is from an edge, below 0 inside.
 */

/**
 * @typedef {Object} Motif
 * @property {Loop[]} loops
 * @property {Array<{points: Loop, closed: boolean}>} lines What to draw, which is more than its loops if it was given extra lines.
 * @property {Field} toEdge
 * @property {number} cx Middle of the largest circle that fits inside it.
 * @property {number} cy Middle of the largest circle that fits inside it.
 * @property {number} inner That circle's radius.
 * @property {number} outer How far its furthest point is from there.
 * @property {number} size Between the two, so a long thin motif isn't treated as a tiny one.
 * @property {Loop} corners Its loops' points, furthest first, as those are the most likely to be in the way.
 */

/**
 * @typedef {Object} Placed
 * @property {Motif} motif
 * @property {number} x Where the middle of its inner circle is on the page.
 * @property {number} y Where the middle of its inner circle is on the page.
 * @property {number} cos
 * @property {number} sin
 * @property {number} scale
 * @property {number} reach How far its furthest point is from there.
 */

// Motifs are placed in rounds, each allowing them to be this much smaller than the last.
const SHRINK = 0.85
// How far apart to look for room, as a share of a motif's size.
const LOOK = 0.4
// The last round looks closer, as gaps it misses stay empty.
const LAST_LOOK = 0.25
// How many ways round to try each motif at a place.
const TURNS = 12
// How many times to halve the difference between a size that fits and one that may not.
const GROW_STEPS = 4
// How closely gaps are measured, as a share of the smallest motif's inner circle.
const PRECISION = 0.02
// Squares along the shape's longer side, in the map of how much room is left.
const MAP_DETAIL = 600
// Squares along a motif's longer side, when looking for its inner circle.
const DETAIL = 40

/** @type {(given: MotifInput, i: number) => Motif} */
const readMotif = (given, i) => {
  const name = `motifs[${i}]`
  const isShape = typeof (/** @type {any} */ (given)?.[Symbol.iterator]) === "function"
  const { shape, lines } = isShape
    ? { shape: given, lines: [] }
    : /** @type {any} */ (fill(name, given ?? null, { lines: [] }, ["shape"]))
  const loops = readShape(shape, isShape ? name : `${name}.shape`)
  const { bounds } = new Edges(loops)
  if (!bounds) throw new TypeError(`${name} has no area.`)
  const toEdge = edgeDistance(loops)

  const { x0, y0, x1, y1 } = bounds
  let step = Math.max(x1 - x0, y1 - y0) / DETAIL
  let [cx, cy, inner] = [x0, y0, -Infinity]
  /** @type {(x: number, y: number) => boolean} */
  const offer = (x, y) => {
    const room = -toEdge(x, y)
    if (room <= inner) return false
    ;[cx, cy, inner] = [x, y, room]
    return true
  }
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) offer(x, y)
  // The best square is close, so nudge it the rest of the way.
  for (const least = step / 100; step > least; ) {
    const [x, y] = [cx, cy]
    const moved = [offer(x + step, y), offer(x - step, y), offer(x, y + step), offer(x, y - step)]
    if (!moved.includes(true)) step /= 2
  }
  if (!(inner > 0)) throw new TypeError(`${name} is too thin to pack.`)

  /** @type {(point: [number, number]) => number} */
  const away = ([x, y]) => Math.hypot(x - cx, y - cy)
  const corners = loops.flat().sort((a, b) => away(b) - away(a))
  const outer = away(corners[0])
  return {
    loops,
    lines: [...loops.map((points) => ({ points, closed: true })), ...readLines(`${name}.lines`, lines)],
    toEdge,
    cx,
    cy,
    inner,
    outer,
    size: Math.sqrt(inner * outer),
    corners,
  }
}

/** How far a point is from something placed. @type {(placed: Placed, x: number, y: number) => number} */
const distanceTo = ({ motif, x: px, y: py, cos, sin, scale }, x, y) => {
  const [dx, dy] = [(x - px) / scale, (y - py) / scale]
  return motif.toEdge(motif.cx + dx * cos + dy * sin, motif.cy - dx * sin + dy * cos) * scale
}

/** A motif's points where it's placed. @type {(placed: Placed, points: Loop) => Loop} */
const place = ({ motif: { cx, cy }, x, y, cos, sin, scale }, points) =>
  points.map(([px, py]) => {
    const [dx, dy] = [(px - cx) * scale, (py - cy) * scale]
    return [x + dx * cos - dy * sin, y + dx * sin + dy * cos]
  })

/** What's been placed, by which squares of the page it's within reach of. */
class PlacedIndex {
  /** @type {Map<number, Placed[]>} */
  #cells = new Map()

  /** @param {number} reach Anything further than this from a point is left out. */
  constructor(reach) {
    this.reach = reach
  }

  /** @type {(placed: Placed) => void} */
  add(placed) {
    const { reach } = this
    const far = placed.reach + reach
    for (let col = Math.floor((placed.x - far) / reach); col <= (placed.x + far) / reach; col++)
      for (let row = Math.floor((placed.y - far) / reach); row <= (placed.y + far) / reach; row++) {
        const key = row * 2 ** 26 + col
        const cell = this.#cells.get(key)
        if (cell) cell.push(placed)
        else this.#cells.set(key, [placed])
      }
  }

  /** @type {(x: number, y: number) => Placed[]} */
  near(x, y) {
    return this.#cells.get(Math.floor(y / this.reach) * 2 ** 26 + Math.floor(x / this.reach)) ?? []
  }

  /** How far a point is from anything placed, up to `most`. @type {(x: number, y: number, most: number) => number} */
  room(x, y, most) {
    let room = most
    for (const placed of this.near(x, y)) {
      // Its furthest point may already be too far away to matter.
      if (Math.hypot(placed.x - x, placed.y - y) - placed.reach >= room) continue
      room = Math.min(room, distanceTo(placed, x, y))
    }
    return room
  }
}

/**
 * A rough map of how much room there is at each place. Most places a motif could go are
 * already full, and this is a much quicker way to tell than measuring.
 */
class RoomMap {
  /** @param {{x0: number, y0: number, x1: number, y1: number}} bounds @param {Field} toShape */
  constructor({ x0, y0, x1, y1 }, toShape) {
    this.x0 = x0
    this.y0 = y0
    this.size = Math.max(x1 - x0, y1 - y0) / MAP_DETAIL
    this.cols = Math.ceil((x1 - x0) / this.size) + 1
    this.rows = Math.ceil((y1 - y0) / this.size) + 1
    this.found = new Float64Array(this.cols * this.rows)
    for (let row = 0; row < this.rows; row++)
      for (let col = 0; col < this.cols; col++)
        this.found[row * this.cols + col] = -toShape(x0 + col * this.size, y0 + row * this.size)
  }

  /** Marks the room that a motif takes, as far as `reach` from it. @type {(placed: Placed, reach: number) => void} */
  add(placed, reach) {
    const far = placed.reach + reach
    const [left, top] = [placed.x - far - this.x0, placed.y - far - this.y0].map((v) => Math.max(0, Math.ceil(v / this.size)))
    const right = Math.min(this.cols - 1, (placed.x + far - this.x0) / this.size)
    const bottom = Math.min(this.rows - 1, (placed.y + far - this.y0) / this.size)
    for (let row = top; row <= bottom; row++)
      for (let col = left; col <= right; col++) {
        const [x, y] = [this.x0 + col * this.size, this.y0 + row * this.size]
        const at = row * this.cols + col
        if (Math.hypot(placed.x - x, placed.y - y) - placed.reach < this.found[at])
          this.found[at] = Math.min(this.found[at], distanceTo(placed, x, y))
      }
  }

  /** The most room there could be at a point. There may be less. @type {(x: number, y: number) => number} */
  most(x, y) {
    const col = Math.round((x - this.x0) / this.size)
    const row = Math.round((y - this.y0) / this.size)
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return -1
    // Moving to the nearest mark can't gain more room than how far it is.
    return this.found[row * this.cols + col] + this.size * Math.SQRT1_2
  }
}

/**
 * Fills a shape with motifs that don't overlap or cross its edge, turned and sized to fit
 * closely. The largest go in first, then smaller ones fill the room between them. The same
 * input always gives the same result.
 * @param {Shape} shape
 * @param {Iterable<MotifInput>} motifs Each place gets one of these at random.
 * @param {PackMotifsOptions} options
 * @returns {Placement[]} Roughly from largest to smallest.
 * @throws {RangeError} A `RangeError` when an option is out of range, or there are no motifs.
 * @throws {TypeError} A `TypeError` when something isn't a shape or a motif, or an option isn't known.
 */
const packMotifs = (shape, motifs, options) => {
  const { gap, seed, rotate } = fill("options", options, { gap: 0, seed: 1, rotate: true }, ["min", "max"])
  const loops = readShape(shape)
  if (typeof motifs === "string" || typeof motifs?.[Symbol.iterator] !== "function")
    throw new TypeError("motifs must be a list of motifs.")
  const kinds = [...motifs].map(readMotif)
  if (!kinds.length) throw new RangeError("motifs must have at least one motif.")
  const min = checkPositive("min", options?.min)
  const max = checkNumber("max", options.max, (v) => v >= min, `at least min, which is ${min}`)
  checkNotNegative("gap", gap)
  checkFlag("rotate", rotate)
  const random = randomFrom(seed)
  const { bounds } = new Edges(loops)
  if (!bounds) return []

  const toShape = edgeDistance(loops)
  const thinnest = kinds.reduce((least, { inner }) => Math.min(least, inner), Infinity)
  // Small motifs need more places looked at, so each gets its own share of them.
  const shares = kinds.map(({ size }) => 1 / size ** 2)
  const total = shares.reduce((sum, share) => sum + share, 0)
  /** @type {() => Motif} */
  const choose = () => {
    let left = random() * total
    return kinds.find((_, i) => (left -= shares[i]) < 0) ?? kinds[0]
  }
  const widest = kinds.reduce((most, { inner }) => Math.max(most, inner), 0)
  const precision = thinnest * min * PRECISION
  /** @type {Placed[]} */
  const all = []
  let index = new PlacedIndex(1)
  const map = new RoomMap(bounds, toShape)

  /** Whether a motif fits where it is, with the gap all round it. @type {(placed: Placed) => boolean} */
  const fits = (placed) => {
    const { motif, cos, sin, scale } = placed
    /** @type {(x: number, y: number) => number} */
    const spare = (x, y) => index.room(x, y, Math.min(index.reach, -toShape(x, y))) - gap - precision / 2
    // Nearly every place fails here, so it's worked out a corner at a time.
    for (const [px, py] of motif.corners) {
      const [dx, dy] = [(px - motif.cx) * scale, (py - motif.cy) * scale]
      if (map.most(placed.x + dx * cos - dy * sin, placed.y + dx * sin + dy * cos) < gap) return false
    }
    if (place(placed, motif.corners).some(([x, y]) => spare(x, y) < 0)) return false
    for (const loop of motif.loops.map((loop) => place(placed, loop))) {
      for (let i = 0; i < loop.length; i++) {
        const [[ax, ay], [bx, by]] = [loop[i], loop[(i + 1) % loop.length]]
        const length = Math.hypot(bx - ax, by - ay)
        // Nothing can be closer than the room there is, so it's safe to skip that far ahead.
        for (let at = 0; at < length; ) {
          const room = spare(ax + ((bx - ax) * at) / length, ay + ((by - ay) * at) / length)
          if (room < 0) return false
          at += Math.max(room, precision)
        }
      }
    }
    // Its edges are clear, but it could still be all round something.
    if (loops.some(([[x, y]]) => distanceTo(placed, x, y) < 0)) return false
    return !all.some((other) => {
      if (Math.hypot(other.x - placed.x, other.y - placed.y) > placed.reach) return false
      return other.motif.loops.some((loop) => {
        const [[x, y]] = place(other, loop.slice(0, 1))
        return distanceTo(placed, x, y) < 0
      })
    })
  }

  // Nothing can be larger than would fill the shape's narrower side.
  const narrow = Math.min(bounds.x1 - bounds.x0, bounds.y1 - bounds.y0) / 2 - gap
  let most = Math.min(max, narrow / thinnest)
  while (most >= min) {
    const least = Math.max(min, most * SHRINK)
    index = new PlacedIndex(widest * most + gap)
    for (const placed of all) index.add(placed)
    visitSpots(bounds, (least * (least === min ? LAST_LOOK : LOOK)) / Math.sqrt(total), random, (x, y) => {
      const motif = choose()
      const needed = motif.inner * least + gap
      if (map.most(x, y) < needed) return
      const toEdge = -toShape(x, y)
      if (toEdge < needed) return
      const room = index.room(x, y, Math.min(toEdge, index.reach))
      if (room < needed) return
      const first = rotate ? random() : 0
      for (let turn = 0; turn < (rotate ? TURNS : 1); turn++) {
        const angle = (first + turn / TURNS) * Math.PI * 2
        /** @type {(scale: number) => Placed} */
        const at = (scale) => ({
          motif,
          x,
          y,
          cos: Math.cos(angle),
          sin: Math.sin(angle),
          scale,
          reach: motif.outer * scale,
        })
        let placed = at(least)
        if (!fits(placed)) continue
        let [low, high] = [least, Math.min(most, (room - gap) / motif.inner)]
        for (let i = 0; i < GROW_STEPS && high > low; i++) {
          const larger = at(i ? (low + high) / 2 : high)
          if (fits(larger)) [low, placed] = [larger.scale, larger]
          else high = larger.scale
        }
        all.push(placed)
        index.add(placed)
        map.add(placed, index.reach)
        return
      }
    })
    if (least === min) break
    most = least
  }

  return all.map((placed) => {
    const { motif, cos, sin, scale } = placed
    const [position] = place(placed, [[0, 0]])
    return {
      motif: kinds.indexOf(motif),
      position,
      scale,
      rotation: (Math.atan2(sin, cos) + Math.PI * 2) % (Math.PI * 2),
      lines: motif.lines.map(({ points, closed }) => ({ points: place(placed, points), closed })),
    }
  })
}

export { packMotifs }
