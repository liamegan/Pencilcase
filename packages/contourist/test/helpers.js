const TURN = Math.PI * 2

/** A many-sided circle, clockwise on screen. */
const circle = (x, y, r, count = 360) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * TURN
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })

/** A rectangle, clockwise on screen. */
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by)

/** How many times a set of lines cross each other, or themselves. */
const crossings = (lines) => {
  const segments = lines.flatMap((line) => {
    const points = line.closed ? [...line.points, line.points[0]] : line.points
    return points.slice(1).map((p, i) => [points[i], p])
  })
  const side = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax)
  let count = 0
  segments.forEach(([a, b], i) => {
    for (let j = i + 1; j < segments.length; j++) {
      const [c, d] = segments[j]
      if (side(a, b, c) * side(a, b, d) < -1e-9 && side(c, d, a) * side(c, d, b) < -1e-9) count++
    }
  })
  return count
}

export { box, circle, crossings, distance }
