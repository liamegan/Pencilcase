import { Edges, between, lengthOf } from "@liamegan1/shared"

/**
 * @typedef {import("./index.js").Line} Line
 * @typedef {Array<[number, number]>} Loop
 */

/**
 * The parts of a line on one side of a shape's edge. A line that's all on that side is
 * returned as it is.
 * @type {(line: Line, edges: Edges, inside: boolean, minLength: number) => Line[]}
 */
const cutLine = (line, edges, inside, minLength) => {
  const { points, closed } = line
  const around = closed ? [...points, points[0]] : points
  /** @type {Loop[]} */
  const pieces = []
  /** @type {Loop | null} */
  let piece = null
  let startKept = false
  let first = true
  let whole = true

  for (let i = 1; i < around.length; i++) {
    const [a, b] = [around[i - 1], around[i]]
    if (a[0] === b[0] && a[1] === b[1]) continue
    const cuts = edges.cuts(a, b)
    // Where the part being kept ends. It's only added once it does, so a crossing that
    // changes nothing leaves no point behind.
    let end = 0
    for (let k = 1; k < cuts.length; k++) {
      const middle = between(a, b, (cuts[k - 1] + cuts[k]) / 2)
      const keep = edges.contains(middle[0], middle[1]) === inside
      if (first) startKept = keep
      first = false
      if (keep) {
        if (!piece) pieces.push((piece = [between(a, b, cuts[k - 1])]))
        end = cuts[k]
      } else {
        if (piece && end) piece.push(between(a, b, end))
        piece = null
        end = 0
        whole = false
      }
    }
    if (piece && end) piece.push(between(a, b, end))
  }

  if (whole) return first ? [] : [line]
  // A closed line that was being kept at its start was cut there too, so join it back up.
  if (closed && startKept && piece && pieces.length > 1) {
    const last = /** @type {Loop} */ (pieces.pop())
    pieces[0] = [...last, ...pieces[0].slice(1)]
  }
  // Lines that only touch a corner can leave specks behind.
  const least = Math.max(minLength, edges.slack * 8)
  return pieces
    .filter((points) => lengthOf(points) >= least)
    .map((points) => ({ points, closed: false }))
}

export { cutLine }
