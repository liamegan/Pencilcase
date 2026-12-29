/** @typedef {import("./index.js").Line} Line */
/** @typedef {{x0: number, y0: number, x1: number, y1: number}} Box */

// Share of the page's size that lines can stray over the edge, so rounding errors can't
// cut up a line that runs along it.
const SLACK = 1e-7

/**
 * The part of a segment inside the box, as fractions of its length, or null.
 * Liang and Barsky's method.
 * @type {(a: number[], b: number[], box: Box) => [number, number] | null}
 */
const inside = ([ax, ay], [bx, by], { x0, y0, x1, y1 }) => {
  let from = 0
  let to = 1
  const dx = bx - ax
  const dy = by - ay
  for (const [step, room] of [
    [-dx, ax - x0],
    [dx, x1 - ax],
    [-dy, ay - y0],
    [dy, y1 - ay],
  ]) {
    if (step === 0) {
      if (room < 0) return null
      continue
    }
    const t = room / step
    if (step < 0) from = Math.max(from, t)
    else to = Math.min(to, t)
  }
  return from <= to ? [from, to] : null
}

/** @type {(a: number[], b: number[], t: number) => [number, number]} */
const between = ([ax, ay], [bx, by], t) => [ax + (bx - ax) * t, ay + (by - ay) * t]

/**
 * Cuts off whatever is outside the page, less its margin. A line that leaves and comes
 * back becomes several; one that never leaves is returned as it is.
 * @param {Line[]} lines
 * @param {number} width
 * @param {number} height
 * @param {number} margin
 * @returns {Line[]}
 */
const cutToPage = (lines, width, height, margin) => {
  const edge = margin - Math.max(width, height) * SLACK
  const box = { x0: edge, y0: edge, x1: width - edge, y1: height - edge }
  /** @type {(point: number[]) => boolean} */
  const isInside = ([x, y]) => x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1

  return lines.flatMap((line) => {
    const { points, closed } = line
    if (points.every(isInside)) return [line]
    const around = closed ? [...points, points[0]] : points
    /** @type {Array<Array<[number, number]>>} */
    const pieces = []
    /** @type {Array<[number, number]> | null} */
    let piece = null
    for (let i = 1; i < around.length; i++) {
      const a = around[i - 1]
      const b = around[i]
      const part = inside(a, b, box)
      if (!part) {
        piece = null
        continue
      }
      const [from, to] = part
      if (!piece || from > 0) pieces.push((piece = [from > 0 ? between(a, b, from) : a]))
      piece.push(to < 1 ? between(a, b, to) : b)
      if (to < 1) piece = null
    }
    // A closed line that starts on the page was cut there too, so join it back up.
    if (closed && pieces.length > 1 && isInside(points[0])) {
      const last = /** @type {Array<[number, number]>} */ (pieces.pop())
      pieces[0] = [...last, ...pieces[0].slice(1)]
    }
    return pieces
      .filter(([first, ...rest]) => rest.some(([x, y]) => x !== first[0] || y !== first[1]))
      .map((piece) => ({ points: piece, closed: false }))
  })
}

export { cutToPage }
