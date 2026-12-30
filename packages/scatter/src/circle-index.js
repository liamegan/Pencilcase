/**
 * @typedef {Object} Level Circles of a similar size.
 * @property {number} largest No circle here has a larger radius.
 * @property {number} cell How wide its squares are.
 * @property {number[][]} circles
 * @property {Map<number, number[][]>} cells The circles whose centre is in each square.
 */

// Rows are numbered far enough apart that columns can't run into the next one.
const ROW = 2 ** 26

/** Circles sorted by size and place, so only nearby ones are looked at however much they vary. */
class CircleIndex {
  /** @type {Map<number, Level>} */
  #levels = new Map()

  /** @type {(x: number, y: number, radius: number) => void} */
  add(x, y, radius) {
    const power = Math.ceil(Math.log2(radius))
    let level = this.#levels.get(power)
    if (!level) {
      const largest = 2 ** power
      level = { largest, cell: largest * 2, circles: [], cells: new Map() }
      this.#levels.set(power, level)
    }
    const key = Math.floor(y / level.cell) * ROW + Math.floor(x / level.cell)
    const circle = [x, y, radius]
    level.circles.push(circle)
    const cell = level.cells.get(key)
    if (cell) cell.push(circle)
    else level.cells.set(key, [circle])
  }

  /**
   * How far a point is from the nearest circle's edge, up to `most`. Once it's known to be
   * below `least`, the search stops and gives any number below that.
   * @type {(x: number, y: number, least: number, most: number) => number}
   */
  room(x, y, least, most) {
    let room = most
    for (const { largest, cell, circles, cells } of this.#levels.values()) {
      const reach = room + largest
      const [firstCol, lastCol] = [Math.floor((x - reach) / cell), Math.floor((x + reach) / cell)]
      const [firstRow, lastRow] = [Math.floor((y - reach) / cell), Math.floor((y + reach) / cell)]
      if ((lastCol - firstCol + 1) * (lastRow - firstRow + 1) > circles.length) {
        room = nearest(circles, x, y, room)
        if (room < least) return room
        continue
      }
      for (let row = firstRow; row <= lastRow; row++) {
        for (let col = firstCol; col <= lastCol; col++) {
          const found = cells.get(row * ROW + col)
          if (!found) continue
          room = nearest(found, x, y, room)
          if (room < least) return room
        }
      }
    }
    return room
  }
}

/** @type {(circles: number[][], x: number, y: number, room: number) => number} */
const nearest = (circles, x, y, room) => {
  for (const [cx, cy, radius] of circles) {
    const [dx, dy] = [cx - x, cy - y]
    room = Math.min(room, Math.sqrt(dx * dx + dy * dy) - radius)
  }
  return room
}

export { CircleIndex }
