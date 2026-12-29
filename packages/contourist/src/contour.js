/**
 * @typedef {import("./grid.js").Grid} Grid
 * @typedef {import("./grid.js").Point} Point
 * @typedef {{x: number, y: number, low: number, high: number}} Tile
 * @typedef {Object} Segments Pieces of a contour, in grid indices.
 * @property {number[]} coords Per segment: x0, y0, x1, y1.
 * @property {number[]} from Id of the grid edge each one starts on.
 * @property {number[]} to Id of the grid edge each one ends on.
 * @property {number[]} cells Index of the cell each one crosses.
 */

// Side of the blocks used to skip parts of the grid that a contour misses.
const TILE = 16

// Cell edges: 0 top, 1 right, 2 bottom, 3 left. Each pair runs from the edge where a
// segment starts to the one where it ends, always with the higher side on its left, so
// neighbours chain up. Corner bits: 1 top-left, 2 top-right, 4 bottom-right, 8 bottom-left.
const CASES = [
  [], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2],
  [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], [],
]
/** @type {Record<number, number[]>} The two saddles when the middle of the cell is inside. */
const JOINED = { 5: [3, 2, 1, 0], 10: [0, 3, 2, 1] }

/**
 * The range of values in each block of cells, so that contouring many levels of one grid
 * can skip most of it.
 * @param {ArrayLike<number>} values
 * @param {Grid} grid
 * @returns {Tile[]}
 */
const makeTiles = (values, { cols, rows }) => {
  const tiles = []
  for (let y = 0; y < rows - 1; y += TILE) {
    for (let x = 0; x < cols - 1; x += TILE) {
      let low = Infinity
      let high = -Infinity
      for (let j = y; j <= Math.min(rows - 1, y + TILE); j++) {
        for (let i = x; i <= Math.min(cols - 1, x + TILE); i++) {
          const v = values[j * cols + i]
          if (v < low) low = v
          if (v > high) high = v
        }
      }
      tiles.push({ x, y, low, high })
    }
  }
  return tiles
}

/**
 * Marching squares. Anything above `level` is inside.
 * @param {ArrayLike<number>} values
 * @param {Grid} grid
 * @param {number} level
 * @param {Tile[]} [tiles]
 * @returns {Segments}
 */
const segmentsAt = (values, { cols, rows }, level, tiles) => {
  /** @type {number[]} */
  const coords = []
  /** @type {number[]} */
  const from = []
  /** @type {number[]} */
  const to = []
  /** @type {number[]} */
  const cells = []

  /** @type {(x0: number, y0: number, x1: number, y1: number) => void} */
  const scan = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * cols + x
        const tl = values[i]
        const tr = values[i + 1]
        const bl = values[i + cols]
        const br = values[i + cols + 1]
        // Waves leave gaps where they never arrive.
        if (!Number.isFinite(tl + tr + bl + br)) continue
        const bits =
          (tl > level ? 1 : 0) | (tr > level ? 2 : 0) | (br > level ? 4 : 0) | (bl > level ? 8 : 0)
        if (bits === 0 || bits === 15) continue

        const saddle = bits === 5 || bits === 10
        const pairs = saddle && (tl + tr + bl + br) / 4 > level ? JOINED[bits] : CASES[bits]
        /** @type {(edge: number, ids: number[]) => void} */
        const add = (edge, ids) => {
          if (edge === 0) {
            coords.push(x + (level - tl) / (tr - tl), y)
            ids.push(i * 2)
          } else if (edge === 1) {
            coords.push(x + 1, y + (level - tr) / (br - tr))
            ids.push((i + 1) * 2 + 1)
          } else if (edge === 2) {
            coords.push(x + (level - bl) / (br - bl), y + 1)
            ids.push((i + cols) * 2)
          } else {
            coords.push(x, y + (level - tl) / (bl - tl))
            ids.push(i * 2 + 1)
          }
        }
        for (let p = 0; p < pairs.length; p += 2) {
          add(pairs[p], from)
          add(pairs[p + 1], to)
          cells.push(y * (cols - 1) + x)
        }
      }
    }
  }

  if (!tiles) scan(0, 0, cols - 1, rows - 1)
  else {
    for (const { x, y, low, high } of tiles) {
      if (low > level || high <= level) continue
      scan(x, y, Math.min(cols - 1, x + TILE), Math.min(rows - 1, y + TILE))
    }
  }
  return { coords, from, to, cells }
}

/**
 * Orders segments into loops, which are all closed as long as the grid's border is
 * outside the shape.
 * @param {{from: number[], to: number[]}} segments
 * @param {number[]} [order] Which segments to try starting from first.
 * @returns {number[][]} Segment indices, a list per loop.
 */
const chain = ({ from, to }, order = from.map((_, s) => s)) => {
  const starts = new Map()
  for (let i = 0; i < from.length; i++) starts.set(from[i], i)
  const used = new Uint8Array(from.length)
  const loops = []

  for (const i of order) {
    if (used[i]) continue
    const loop = []
    let s = i
    while (s !== undefined && !used[s]) {
      used[s] = 1
      loop.push(s)
      s = starts.get(to[s])
    }
    loops.push(loop)
  }
  return loops
}

/** @type {(loop: Point[]) => number} */
const area = (loop) => {
  let sum = 0
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    sum += loop[j][0] * loop[i][1] - loop[i][0] * loop[j][1]
  }
  return Math.abs(sum) / 2
}

/** @type {(px: number, py: number, ax: number, ay: number, bx: number, by: number) => number} */
const segmentDistanceSq = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax
  const dy = by - ay
  const len = dx * dx + dy * dy
  const t = len ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / len)) : 0
  const ex = px - ax - t * dx
  const ey = py - ay - t * dy
  return ex * ex + ey * ey
}

/**
 * Douglas-Peucker on an open line.
 * @param {Point[]} points
 * @param {number} tolerance Furthest a dropped point may sit from the result.
 * @returns {Point[]}
 */
const simplifyLine = (points, tolerance) => {
  if (tolerance <= 0 || points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  for (let pair = stack.pop(); pair; pair = stack.pop()) {
    const [a, b] = pair
    const [ax, ay] = points[a]
    const [bx, by] = points[b]
    let worst = tolerance * tolerance
    let index = -1
    for (let i = a + 1; i < b; i++) {
      const d = segmentDistanceSq(points[i][0], points[i][1], ax, ay, bx, by)
      if (d > worst) [worst, index] = [d, i]
    }
    if (index < 0) continue
    keep[index] = 1
    stack.push([a, index], [index, b])
  }
  return points.filter((_, i) => keep[i])
}

/**
 * Douglas-Peucker on a closed loop, without a repeated last point.
 * @param {Point[]} loop
 * @param {number} tolerance
 * @returns {Point[]}
 */
const simplifyLoop = (loop, tolerance) => {
  if (tolerance <= 0 || loop.length < 4) return loop
  const [ox, oy] = loop[0]
  let far = 0
  let farthest = -1
  loop.forEach(([x, y], i) => {
    const d = (x - ox) ** 2 + (y - oy) ** 2
    if (d > farthest) [far, farthest] = [i, d]
  })
  const there = simplifyLine(loop.slice(0, far + 1), tolerance)
  const back = simplifyLine([...loop.slice(far), loop[0]], tolerance)
  const simple = [...there, ...back.slice(1, -1)]
  return simple.length > 2 ? simple : loop
}

/**
 * Closed loops where a grid crosses a level, in grid indices.
 * @param {ArrayLike<number>} values
 * @param {Grid} grid
 * @param {number} level
 * @param {number} minArea Smallest loop to keep, in square samples.
 * @param {Tile[]} tiles
 * @returns {Point[][]} Loops without a repeated last point.
 */
const contour = (values, grid, level, minArea, tiles) => {
  const segments = segmentsAt(values, grid, level, tiles)
  const { coords } = segments
  return chain(segments)
    .map((loop) => loop.map((s) => /** @type {Point} */ ([coords[s * 4], coords[s * 4 + 1]])))
    .filter((loop) => loop.length > 2 && area(loop) > minArea)
}

/**
 * The parts of a contour where `walls` is positive, cut exactly at the wall.
 * @param {ArrayLike<number>} values
 * @param {ArrayLike<number>} walls
 * @param {Grid} grid
 * @param {number} level
 * @param {number} minLength Shortest line to keep, in samples.
 * @param {Tile[]} tiles
 * @returns {Point[][]} Open lines. Closed ones, if any, repeat their first point.
 */
const contourWithin = (values, walls, grid, level, minLength, tiles) => {
  const { cols, rows } = grid
  const { coords, from, to } = segmentsAt(values, grid, level, tiles)
  /** @type {(x: number, y: number) => number} */
  const wallAt = (x, y) => {
    const ix = Math.min(cols - 2, Math.floor(x))
    const iy = Math.min(rows - 2, Math.floor(y))
    const fx = x - ix
    const fy = y - iy
    const i = iy * cols + ix
    return (
      (walls[i] * (1 - fx) + walls[i + 1] * fx) * (1 - fy) +
      (walls[i + cols] * (1 - fx) + walls[i + cols + 1] * fx) * fy
    )
  }

  /** @type {{coords: number[], from: number[], to: number[]}} */
  const kept = { coords: [], from: [], to: [] }
  // Cut ends join to nothing, so each gets an id of its own.
  let cutId = -1
  for (let s = 0; s < from.length; s++) {
    let [ax, ay, bx, by] = coords.slice(s * 4, s * 4 + 4)
    const a = wallAt(ax, ay)
    const b = wallAt(bx, by)
    if (a <= 0 && b <= 0) continue
    const cx = ax + ((bx - ax) * a) / (a - b)
    const cy = ay + ((by - ay) * a) / (a - b)
    if (a <= 0) [ax, ay] = [cx, cy]
    if (b <= 0) [bx, by] = [cx, cy]
    kept.coords.push(ax, ay, bx, by)
    kept.from.push(a <= 0 ? cutId-- : from[s])
    kept.to.push(b <= 0 ? cutId-- : to[s])
  }

  const ends = new Set(kept.to)
  const order = kept.from.map((_, s) => s)
  // Open lines have to be followed from their first segment.
  const starts = [
    ...order.filter((s) => !ends.has(kept.from[s])),
    ...order.filter((s) => ends.has(kept.from[s])),
  ]
  return chain(kept, starts)
    .map((line) => {
      const last = line[line.length - 1] * 4
      /** @type {Point[]} */
      const points = line.map((s) => [kept.coords[s * 4], kept.coords[s * 4 + 1]])
      points.push([kept.coords[last + 2], kept.coords[last + 3]])
      return points
    })
    .filter((line) => lengthOf(line) > minLength)
}

/** @type {(line: Point[]) => number} */
const lengthOf = (line) => {
  let length = 0
  for (let i = 1; i < line.length; i++) {
    length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
  }
  return length
}

export {
  chain,
  contour,
  contourWithin,
  lengthOf,
  makeTiles,
  segmentsAt,
  segmentDistanceSq,
  simplifyLine,
  simplifyLoop,
}
