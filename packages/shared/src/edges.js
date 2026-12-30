/** @typedef {import("./shape.js").Loop} Loop */

// Share of the shape's size within which something counts as on its edge. Far too small to
// see, but well clear of rounding errors.
const SLACK = 1e-7

const MAX_ROWS = 4096

/** A shape's edges sorted into rows down the page, so only nearby ones are looked at. */
class Edges {
  /** Flat, as ax, ay, bx, by for each edge. */
  #coords
  /** @type {number[][]} The edges that touch each row. */
  #rows = []
  #top = Infinity
  #height = 1
  /** How close to an edge counts as on it. */
  slack
  /** The box round the shape, or null if it has no edges. @type {{x0: number, y0: number, x1: number, y1: number} | null} */
  bounds = null

  /** @param {Loop[]} loops */
  constructor(loops) {
    const coords = loops.flatMap((loop) =>
      loop.flatMap(([ax, ay], i) => {
        const [bx, by] = loop[(i + 1) % loop.length]
        return ax === bx && ay === by ? [] : [ax, ay, bx, by]
      })
    )
    this.#coords = Float64Array.from(coords)
    let [left, right, bottom] = [Infinity, -Infinity, -Infinity]
    for (const [x, y] of loops.flat()) {
      left = Math.min(left, x)
      right = Math.max(right, x)
      this.#top = Math.min(this.#top, y)
      bottom = Math.max(bottom, y)
    }
    const count = coords.length / 4
    this.slack = count ? Math.max(right - left, bottom - this.#top) * SLACK : 0
    if (!count) return
    this.bounds = { x0: left, y0: this.#top, x1: right, y1: bottom }
    // Room for anything that's just past the edge, but still counts as on it.
    this.#top -= this.slack
    const rows = Math.min(MAX_ROWS, Math.max(1, Math.ceil(count / 2)))
    this.#height = (bottom + this.slack - this.#top) / rows || 1
    this.#rows = Array.from({ length: rows }, () => [])
    for (let e = 0; e < count; e++) {
      const [, ay, , by] = this.#coords.subarray(e * 4, e * 4 + 4)
      const last = this.#rowAt(Math.max(ay, by) + this.slack)
      for (let row = this.#rowAt(Math.min(ay, by) - this.slack); row <= last; row++)
        this.#rows[row].push(e)
    }
  }

  /** @type {(y: number) => number} */
  #rowAt(y) {
    const row = Math.floor((y - this.#top) / this.#height)
    return Math.max(0, Math.min(this.#rows.length - 1, row))
  }

  /**
   * Whether a point is inside the shape or on its edge.
   * @type {(x: number, y: number) => boolean}
   */
  contains(x, y) {
    if (!this.#rows.length) return false
    const c = this.#coords
    let inside = false
    for (const e of this.#rows[this.#rowAt(y)]) {
      const [ax, ay, bx, by] = [c[e * 4], c[e * 4 + 1], c[e * 4 + 2], c[e * 4 + 3]]
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
      if (Math.hypot(ax + dx * t - x, ay + dy * t - y) <= this.slack) return true
      if (ay > y !== by > y && x < ax + ((y - ay) / dy) * dx) inside = !inside
    }
    return inside
  }

  /**
   * Where a segment may go in or out of the shape, as shares of its length in order, with
   * 0 and 1 at the ends. That's wherever it crosses an edge, or starts or stops running
   * along one.
   * @type {(p: readonly number[], q: readonly number[]) => number[]}
   */
  cuts([px, py], [qx, qy]) {
    const [rx, ry] = [qx - px, qy - py]
    const length = Math.hypot(rx, ry)
    if (!this.#rows.length) return [0, 1]
    const { slack } = this
    const c = this.#coords
    const [left, right] = [Math.min(px, qx) - slack, Math.max(px, qx) + slack]
    const [top, bottom] = [Math.min(py, qy) - slack, Math.max(py, qy) + slack]

    /** @type {number[]} */
    const found = []
    const first = this.#rowAt(top)
    const last = this.#rowAt(bottom)
    for (let row = first; row <= last; row++) {
      for (const e of this.#rows[row]) {
        const [ax, ay, bx, by] = [c[e * 4], c[e * 4 + 1], c[e * 4 + 2], c[e * 4 + 3]]
        // An edge can be in many rows. Only the first one here looks at it.
        if (row > first && this.#rowAt(Math.min(ay, by) - slack) < row) continue
        if (Math.max(ax, bx) < left || Math.min(ax, bx) > right) continue
        if (Math.max(ay, by) < top || Math.min(ay, by) > bottom) continue
        // How far each end of the edge is from the segment's line, to one side or the other.
        const a = ((ax - px) * ry - (ay - py) * rx) / length
        const b = ((bx - px) * ry - (by - py) * rx) / length
        if (Math.abs(a) <= slack) found.push(((ax - px) * rx + (ay - py) * ry) / length ** 2)
        if (Math.abs(b) <= slack) found.push(((bx - px) * rx + (by - py) * ry) / length ** 2)
        if (a > 0 !== b > 0) {
          const t = a / (a - b)
          const [x, y] = [ax + (bx - ax) * t, ay + (by - ay) * t]
          found.push(((x - px) * rx + (y - py) * ry) / length ** 2)
        }
      }
    }
    // Several edges can meet at one cut, so drop any that are as good as the same.
    const least = (4 * slack) / length
    const cuts = [0]
    for (const t of found.sort((a, b) => a - b))
      if (t - cuts[cuts.length - 1] > least && t < 1 - least) cuts.push(t)
    cuts.push(1)
    return cuts
  }
}

export { Edges }
