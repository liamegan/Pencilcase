/**
 * @typedef {Object} Segment
 * @property {number} ax
 * @property {number} ay
 * @property {number} bx
 * @property {number} by
 * @property {number} line Which line it's part of.
 * @property {number} index Which of that line's segments it is.
 * @property {number} along How far along the line it starts.
 */

// Cell coordinates are packed into one number, which is much quicker to look up than a
// string. Cells further out than this can share one, which only costs time.
const SPAN = 65536

/** Segments sorted into squares, to find those near another. */
class SegmentIndex {
  /** @type {Map<number, Segment[]>} */
  #cells = new Map()
  #cell

  /** @param {number} cell Size of a square. */
  constructor(cell) {
    this.#cell = cell
  }

  /**
   * @param {Segment} segment
   * @param {number} pad How far from the segment it should still be found.
   */
  add(segment, pad) {
    for (const key of this.#keys(segment, pad)) {
      const list = this.#cells.get(key)
      if (list) list.push(segment)
      else this.#cells.set(key, [segment])
    }
  }

  /**
   * Every segment that may be within `pad` of this one, once each.
   * @param {Pick<Segment, "ax" | "ay" | "bx" | "by">} segment
   * @param {number} pad
   * @returns {Set<Segment>}
   */
  near(segment, pad) {
    /** @type {Set<Segment>} */
    const found = new Set()
    for (const key of this.#keys(segment, pad))
      for (const other of this.#cells.get(key) ?? []) found.add(other)
    return found
  }

  /** @type {(segment: Pick<Segment, "ax" | "ay" | "bx" | "by">, pad: number) => Set<number>} */
  #keys({ ax, ay, bx, by }, pad) {
    const cell = this.#cell
    /** @type {Set<number>} */
    const keys = new Set()
    // Half a cell apart, so looking a quarter of a cell either side leaves no gaps.
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (cell / 2)))
    const reach = pad + cell / 4
    for (let s = 0; s <= steps; s++) {
      const x = ax + ((bx - ax) * s) / steps
      const y = ay + ((by - ay) * s) / steps
      const lastCol = Math.floor((x + reach) / cell)
      const lastRow = Math.floor((y + reach) / cell)
      for (let i = Math.floor((x - reach) / cell); i <= lastCol; i++)
        for (let j = Math.floor((y - reach) / cell); j <= lastRow; j++) keys.add(i * SPAN + j)
    }
    return keys
  }
}

export { SegmentIndex }
