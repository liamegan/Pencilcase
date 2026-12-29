/** A wavy blob, as a list of points. */
const blob = (x, y, size) =>
  Array.from({ length: 180 }, (_, i) => {
    const a = (i / 180) * Math.PI * 2
    const r = size * (0.72 + 0.19 * Math.sin(a * 5) + 0.09 * Math.sin(a * 3 + 1))
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })

export { blob }
