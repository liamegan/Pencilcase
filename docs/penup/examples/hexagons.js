/**
 * A honeycomb drawn the untidy way: whole hexagons in a jumbled order, so most
 * edges are there twice, and with more points than straight lines need.
 */
const hexagons = (width, height, size) => {
  const out = []
  const across = size * Math.sqrt(3)
  for (let row = 0; row * size * 1.5 < height + size; row++) {
    for (let column = 0; column * across < width + across; column++) {
      const x = (column + (row % 2) / 2) * across
      const y = row * size * 1.5
      const corner = (i) => {
        const angle = ((i + 0.5) / 6) * Math.PI * 2
        return [x + size * Math.cos(angle), y + size * Math.sin(angle)]
      }
      const points = Array.from({ length: 24 }, (_, i) => {
        const [a, b] = [corner(Math.floor(i / 4)), corner(Math.floor(i / 4) + 1)]
        const t = (i % 4) / 4
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      })
      out.push({ points, closed: true })
    }
  }
  // The same jumble every time.
  const jumble = (i) => (Math.sin(i * 12.9898) * 43758.5453) % 1
  return out.map((line, i) => [jumble(i), line]).sort(([a], [b]) => a - b).map(([, line]) => line)
}

export { hexagons }
