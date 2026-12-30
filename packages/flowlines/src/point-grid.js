const MAX_CELLS = 4e6

/**
 * @template {Float64Array | Int32Array} T
 * @param {T} from
 * @param {T} to
 * @returns {T}
 */
const copyInto = (from, to) => {
  to.set(from)
  return to
}

/**
 * Points that lines have been through, to find any near another point. Each one remembers
 * its line and how far along it is, so a line can ignore the points just behind it.
 */
class PointGrid {
  #x0
  #y0
  #cell
  #cols
  #rows
  /** The latest point in each cell. Each leads to the one before, down to -1. */
  #heads
  #next = new Int32Array(1024)
  #xs = new Float64Array(1024)
  #ys = new Float64Array(1024)
  #alongs = new Float64Array(1024)
  #lines = new Int32Array(1024)
  #count = 0
  /** @type {Set<number>} */
  #dropped = new Set()

  /**
   * @param {{x0: number, y0: number, x1: number, y1: number}} bounds
   * @param {number} spacing About how far apart lines are.
   */
  constructor({ x0, y0, x1, y1 }, spacing) {
    const [width, height] = [x1 - x0 + 2 * spacing, y1 - y0 + 2 * spacing]
    this.#cell = Math.max(spacing, Math.sqrt((width * height) / MAX_CELLS))
    this.#x0 = x0 - spacing
    this.#y0 = y0 - spacing
    this.#cols = Math.ceil(width / this.#cell) + 1
    this.#rows = Math.ceil(height / this.#cell) + 1
    this.#heads = new Int32Array(this.#cols * this.#rows).fill(-1)
  }

  /** @type {(x: number) => number} */
  #col(x) {
    return Math.min(this.#cols - 1, Math.max(0, Math.floor((x - this.#x0) / this.#cell)))
  }

  /** @type {(y: number) => number} */
  #row(y) {
    return Math.min(this.#rows - 1, Math.max(0, Math.floor((y - this.#y0) / this.#cell)))
  }

  /** @type {(x: number, y: number, line: number, along: number) => void} */
  add(x, y, line, along) {
    if (this.#count === this.#xs.length) this.#grow()
    const i = this.#count++
    this.#xs[i] = x
    this.#ys[i] = y
    this.#alongs[i] = along
    this.#lines[i] = line
    const cell = this.#row(y) * this.#cols + this.#col(x)
    this.#next[i] = this.#heads[cell]
    this.#heads[cell] = i
  }

  /** Forgets a line's points. @type {(line: number) => void} */
  drop(line) {
    this.#dropped.add(line)
  }

  /** @type {(line: number) => boolean} */
  has(line) {
    return !this.#dropped.has(line)
  }

  /**
   * The line with a point within `radius`, or -1. It ignores points of `line` itself within
   * `lag` of `along`.
   * @type {(x: number, y: number, radius: number, line?: number, along?: number, lag?: number) => number}
   */
  near(x, y, radius, line = -1, along = 0, lag = 0) {
    const [firstCol, lastCol] = [this.#col(x - radius), this.#col(x + radius)]
    const lastRow = this.#row(y + radius)
    for (let row = this.#row(y - radius); row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        for (let i = this.#heads[row * this.#cols + col]; i >= 0; i = this.#next[i]) {
          const dx = this.#xs[i] - x
          const dy = this.#ys[i] - y
          if (dx * dx + dy * dy >= radius * radius) continue
          const owner = this.#lines[i]
          if (owner === line && Math.abs(this.#alongs[i] - along) < lag) continue
          if (this.#dropped.has(owner)) continue
          return owner
        }
      }
    }
    return -1
  }

  #grow() {
    const size = this.#xs.length * 2
    this.#xs = copyInto(this.#xs, new Float64Array(size))
    this.#ys = copyInto(this.#ys, new Float64Array(size))
    this.#alongs = copyInto(this.#alongs, new Float64Array(size))
    this.#lines = copyInto(this.#lines, new Int32Array(size))
    this.#next = copyInto(this.#next, new Int32Array(size))
  }
}

export { PointGrid }
