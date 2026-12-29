// Cells along the longer side, at most.
const MOST_CELLS = 1000

/** A fixed set of points, sorted into squares to find the nearest while others are taken away. */
class PointGrid {
  /** @type {number[][]} */
  #cells
  /** Where each point sits in its cell's list, or -1 once removed. */
  #slot
  #cellOf
  #points
  #size
  #x0 = Infinity
  #y0 = Infinity
  #cell
  #cols
  #rows

  /** @param {Array<readonly [number, number]>} points Known from now on by their index. */
  constructor(points) {
    this.#points = points
    this.#size = points.length
    let x1 = -Infinity
    let y1 = -Infinity
    for (const [x, y] of points) {
      this.#x0 = Math.min(this.#x0, x)
      this.#y0 = Math.min(this.#y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
    const width = points.length ? x1 - this.#x0 : 0
    const height = points.length ? y1 - this.#y0 : 0
    // About four points to a cell, when they're spread evenly.
    this.#cell =
      Math.max(
        2 * Math.sqrt((width * height) / (points.length || 1)),
        Math.max(width, height) / MOST_CELLS
      ) || 1
    this.#cols = Math.floor(width / this.#cell) + 1
    this.#rows = Math.floor(height / this.#cell) + 1
    this.#cells = Array.from({ length: this.#cols * this.#rows }, () => [])
    this.#slot = new Int32Array(points.length)
    this.#cellOf = new Int32Array(points.length)
    points.forEach(([x, y], id) => {
      const c =
        Math.floor((y - this.#y0) / this.#cell) * this.#cols +
        Math.floor((x - this.#x0) / this.#cell)
      this.#cellOf[id] = c
      this.#slot[id] = this.#cells[c].push(id) - 1
    })
  }

  /** How many points are left. */
  get size() {
    return this.#size
  }

  /** @param {number} id */
  has(id) {
    return this.#slot[id] >= 0
  }

  /** @param {number} id */
  remove(id) {
    const slot = this.#slot[id]
    if (slot < 0) return
    const list = this.#cells[this.#cellOf[id]]
    // The last point takes its place, so nothing else has to move.
    const moved = list[list.length - 1]
    list[slot] = moved
    this.#slot[moved] = slot
    list.pop()
    this.#slot[id] = -1
    this.#size--
  }

  /**
   * The nearest point left, or -1. Ties go to the lowest index, so the answer doesn't
   * depend on the order points were removed in.
   * @param {readonly number[]} from
   * @param {number} [furthest]
   */
  nearest([x, y], furthest = Infinity) {
    if (!this.#size) return -1
    const cell = this.#cell
    const lastCol = this.#cols - 1
    const lastRow = this.#rows - 1
    const ci = Math.floor((x - this.#x0) / cell)
    const cj = Math.floor((y - this.#y0) / cell)
    // Work outwards in square rings. Outside this range, a ring misses the grid.
    const first = Math.max(0, -ci, ci - lastCol, -cj, cj - lastRow)
    const last = Math.max(Math.abs(ci), Math.abs(ci - lastCol), Math.abs(cj), Math.abs(cj - lastRow))
    let best = -1
    let bestSquared = furthest * furthest
    for (let r = first; r <= last; r++) {
      const gap = (r - 1) * cell
      if (gap > 0 && gap * gap > bestSquared) break
      for (let j = Math.max(cj - r, 0); j <= Math.min(cj + r, lastRow); j++) {
        // Rows at the top and bottom of the ring are whole; the rest are just its sides.
        const whole = Math.abs(j - cj) === r
        const step = whole ? 1 : 2 * r
        const start = whole ? Math.max(ci - r, 0) : ci - r
        for (let i = start; i <= Math.min(ci + r, lastCol); i += step) {
          if (i < 0) continue
          for (const id of this.#cells[j * this.#cols + i]) {
            const [px, py] = this.#points[id]
            const squared = (px - x) ** 2 + (py - y) ** 2
            if (squared < bestSquared || (squared === bestSquared && (best < 0 || id < best))) {
              best = id
              bestSquared = squared
            }
          }
        }
      }
    }
    return best
  }
}

export { PointGrid }
