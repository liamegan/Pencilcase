/** Test shapes on a 1000 × 1000 page, as functions that say whether a point is inside. */
const TURN = Math.PI * 2
const SHAPES = {
  square: (x, y) => x > 300 && x < 700 && y > 250 && y < 650,
  frame: (x, y) => x > 60 && x < 940 && y > 60 && y < 940 && Math.hypot(x - 600, y - 420) > 170,
  dumbbell: (x, y) =>
    (x > 60 && x < 376 && y > 160 && y < 780) ||
    (x > 625 && x < 938 && y > 160 && y < 780) ||
    (x > 300 && x < 700 && y > 430 && y < 547),
  splat: (x, y) => {
    const a = Math.atan2(y - 500, x - 500)
    return Math.hypot(x - 500, y - 500) < 8.8 * (34 + 9 * Math.sin(a * 5) + 5 * Math.sin(a * 3 + 1))
  },
  star: (x, y) => {
    const half = TURN / 10
    const turned = Math.atan2(y - 500, x - 500) + TURN / 4 + half
    const a = Math.abs((((turned % (half * 2)) + half * 2) % (half * 2)) - half)
    const r = Math.hypot(x - 500, y - 500)
    const notch = [194 * Math.cos(half), 194 * Math.sin(half)]
    return (notch[0] - 440) * (r * Math.sin(a)) - notch[1] * (r * Math.cos(a) - 440) > 0
  },
  low: (x, y) => Math.hypot(x - 520, y - 700) < 80,
  middle: (x, y) => Math.hypot(x - 520, y - 480) < 90,
}

/** Antialiased coverage, 0..1, from 16 points in each sample. */
const cover = (name, width, height = width, page = 1000) => {
  const data = new Float32Array(width * height)
  const size = page / width
  for (let i = 0; i < data.length; i++) {
    const x = i % width
    const y = (i - x) / width
    for (let k = 0; k < 16; k++) {
      const px = (x + ((k % 4) + 0.5) / 4) * size
      const py = (y + (Math.floor(k / 4) + 0.5) / 4) * size
      if (SHAPES[name](px, py)) data[i] += 1 / 16
    }
  }
  return data
}

export { cover }
