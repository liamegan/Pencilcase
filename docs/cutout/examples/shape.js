/** A star, as a loop of points. */
const star = (x, y, size) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2
    const r = i % 2 ? size * 0.45 : size
    return [x + r * Math.sin(a), y - r * Math.cos(a)]
  })

const pathOf = ({ points, closed }) => `M${points.map((point) => point.join(" ")).join("L")}${closed ? "Z" : ""}`

export { pathOf, star }
