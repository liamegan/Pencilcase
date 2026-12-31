/**
 * @typedef {[number, number]} Point
 * @typedef {Point[]} Loop
 * @typedef {{a: number, b: number, turns: number, fresh: boolean}} Edge
 *   Joins two vertices, and says how many more loops run along it from a to b than back.
 * @typedef {{to: number, angle: number, turns: number, inside: boolean, outside: boolean}} Spoke
 *   An edge as seen from one of its vertices, and whether it's filled to its left and right.
 */

// Share of the loops' size within which points count as the same. Far too small to see, but
// well clear of rounding errors.
const SLACK = 1e-7
// Splitting an edge moves it by a hair, which can make it touch another, so it's repeated.
const MAX_PASSES = 12

/** Finds or adds vertices, so points as good as the same become one. */
class Vertices {
  /** @type {Point[]} */
  points = []
  /** @type {Map<number, number[]>} */
  #bins = new Map()

  /** @param {number} left @param {number} top @param {number} slack */
  constructor(left, top, slack) {
    this.left = left
    this.top = top
    this.slack = slack
  }

  /** @type {(x: number, y: number) => number} */
  at(x, y) {
    const { slack, points } = this
    const size = slack * 4
    /** @type {(col: number, row: number) => number} */
    const key = (col, row) => (col + 2) * 2 ** 26 + row + 2
    const [col, row] = [(x - this.left) / size, (y - this.top) / size]
    for (let i = Math.floor(col - 0.25); i <= col + 0.25; i++)
      for (let j = Math.floor(row - 0.25); j <= row + 0.25; j++)
        for (const v of this.#bins.get(key(i, j)) ?? [])
          if (Math.hypot(points[v][0] - x, points[v][1] - y) <= slack) return v
    const own = key(Math.floor(col), Math.floor(row))
    const bin = this.#bins.get(own)
    if (bin) bin.push(points.length)
    else this.#bins.set(own, [points.length])
    return points.push([x, y]) - 1
  }
}

/** Edges by the vertices they join, so those that lie on each other become one. */
class EdgeSet {
  /** @type {Map<number, Edge>} */
  #found = new Map()

  /** @type {(a: number, b: number, turns: number, fresh: boolean) => void} */
  add(a, b, turns, fresh) {
    if (a === b) return
    if (a > b) [a, b, turns] = [b, a, -turns]
    const key = a * 2 ** 26 + b
    const edge = this.#found.get(key)
    if (edge) {
      edge.turns += turns
      edge.fresh ||= fresh
    } else this.#found.set(key, { a, b, turns, fresh })
  }

  get list() {
    return [...this.#found.values()]
  }
}

/** Sorts edges into rows down the page. */
class Rows {
  /** @type {Edge[][]} */
  rows

  /** @param {Edge[]} edges @param {Point[]} points @param {number} slack */
  constructor(edges, points, slack) {
    let [top, bottom] = [Infinity, -Infinity]
    for (const { a, b } of edges) {
      top = Math.min(top, points[a][1], points[b][1])
      bottom = Math.max(bottom, points[a][1], points[b][1])
    }
    const count = Math.max(1, Math.ceil(Math.sqrt(edges.length) * 2))
    this.top = top
    this.height = (bottom - top) / count || 1
    this.rows = Array.from({ length: count }, () => [])
    for (const edge of edges) {
      const [ay, by] = [points[edge.a][1], points[edge.b][1]]
      const last = this.at(Math.max(ay, by) + slack)
      for (let row = this.at(Math.min(ay, by) - slack); row <= last; row++) this.rows[row].push(edge)
    }
  }

  /** @type {(y: number) => number} */
  at(y) {
    return Math.max(0, Math.min(this.rows.length - 1, Math.floor((y - this.top) / this.height)))
  }
}

/**
 * Where each edge has to be split, so that edges only ever meet at their ends.
 * @type {(edges: Edge[], vertices: Vertices) => Map<Edge, Set<number>>}
 */
const findSplits = (edges, vertices) => {
  const { points, slack } = vertices
  /** @type {Map<Edge, Set<number>>} */
  const splits = new Map()
  /** @type {(edge: Edge, v: number) => void} */
  const split = (edge, v) => {
    if (v === edge.a || v === edge.b) return
    const found = splits.get(edge)
    if (found) found.add(v)
    else splits.set(edge, new Set([v]))
  }
  /** Whether a vertex is on an edge, clear of its ends. @type {(edge: Edge, v: number) => boolean} */
  const touches = ({ a, b }, v) => {
    if (v === a || v === b) return false
    const [ax, ay] = points[a]
    const [dx, dy] = [points[b][0] - ax, points[b][1] - ay]
    const [px, py] = [points[v][0] - ax, points[v][1] - ay]
    const length = Math.hypot(dx, dy)
    const along = (px * dx + py * dy) / length
    return along > 0 && along < length && Math.abs(px * dy - py * dx) / length <= slack
  }
  /** @type {(e: Edge, f: Edge) => void} */
  const compare = (e, f) => {
    let touching = false
    for (const [edge, v] of /** @type {Array<[Edge, number]>} */ ([[e, f.a], [e, f.b], [f, e.a], [f, e.b]]))
      if (touches(edge, v)) {
        split(edge, v)
        touching = true
      }
    if (touching || e.a === f.a || e.a === f.b || e.b === f.a || e.b === f.b) return
    const [ax, ay] = points[e.a]
    const [rx, ry] = [points[e.b][0] - ax, points[e.b][1] - ay]
    const [cx, cy] = points[f.a]
    const [sx, sy] = [points[f.b][0] - cx, points[f.b][1] - cy]
    const across = rx * sy - ry * sx
    if (!across) return
    const t = ((cx - ax) * sy - (cy - ay) * sx) / across
    const u = ((cx - ax) * ry - (cy - ay) * rx) / across
    if (t <= 0 || t >= 1 || u <= 0 || u >= 1) return
    const v = vertices.at(ax + rx * t, ay + ry * t)
    split(e, v)
    split(f, v)
  }

  const index = new Rows(edges, points, slack)
  index.rows.forEach((row, r) => {
    const boxes = row
      .map((edge) => {
        const [[ax, ay], [bx, by]] = [points[edge.a], points[edge.b]]
        return {
          edge,
          left: Math.min(ax, bx) - slack,
          right: Math.max(ax, bx),
          top: Math.min(ay, by) - slack,
          bottom: Math.max(ay, by),
        }
      })
      .sort((p, q) => p.left - q.left)
    boxes.forEach((p, i) => {
      for (let j = i + 1; j < boxes.length && boxes[j].left <= p.right; j++) {
        const q = boxes[j]
        if (!p.edge.fresh && !q.edge.fresh) continue
        if (p.top > q.bottom || q.top > p.bottom) continue
        // Two edges can share many rows. Only the first one compares them.
        if (index.at(Math.max(p.top, q.top)) === r) compare(p.edge, q.edge)
      }
    })
  })
  return splits
}

/** @type {(loops: Loop[], vertices: Vertices) => Edge[]} */
const splitEdges = (loops, vertices) => {
  const { points } = vertices
  const first = new EdgeSet()
  for (const loop of loops) {
    const ids = loop.map(([x, y]) => vertices.at(x, y))
    ids.forEach((id, i) => first.add(id, ids[(i + 1) % ids.length], 1, true))
  }
  let edges = first.list
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    const splits = findSplits(edges, vertices)
    if (!splits.size) break
    const next = new EdgeSet()
    for (const edge of edges) {
      const { a, b, turns } = edge
      const found = splits.get(edge)
      if (!found) {
        next.add(a, b, turns, false)
        continue
      }
      const [ax, ay] = points[a]
      const [dx, dy] = [points[b][0] - ax, points[b][1] - ay]
      /** @type {(v: number) => number} */
      const along = (v) => (points[v][0] - ax) * dx + (points[v][1] - ay) * dy
      const stops = [a, ...[...found].sort((p, q) => along(p) - along(q)), b]
      for (let i = 1; i < stops.length; i++) next.add(stops[i - 1], stops[i], turns, true)
    }
    edges = next.list
  }
  // Loops that run both ways along an edge cancel out, and leave the same on each side.
  return edges.filter(({ turns }) => turns)
}

/** Twice the area inside a loop. It's negative for a hole. @type {(loop: Loop) => number} */
const doubleArea = (loop) =>
  loop.reduce((sum, [x, y], i) => {
    const [nx, ny] = loop[(i + 1) % loop.length]
    return sum + x * ny - nx * y
  }, 0)

/** Drops points that a straight line runs through. @type {(loop: Loop, slack: number) => Loop} */
const dropStraight = (loop, slack) => {
  /** @type {Loop} */
  const kept = []
  loop.forEach(([x, y], i) => {
    const [ax, ay] = kept[kept.length - 1] ?? loop[loop.length - 1]
    const [bx, by] = loop[(i + 1) % loop.length]
    const [dx, dy] = [bx - ax, by - ay]
    const length = Math.hypot(dx, dy)
    const straight = length > 0 && Math.abs((x - ax) * dy - (y - ay) * dx) / length <= slack
    if (!straight || (x - ax) * (bx - x) + (y - ay) * (by - y) < 0) kept.push([x, y])
  })
  return kept
}

/**
 * The outlines of everywhere that loops fill. The result never crosses or overlaps itself.
 * Its outlines run clockwise on screen, and its holes the other way.
 * @param {Loop[]} loops They can cross, touch and lie on each other.
 * @param {(turns: number) => boolean} isFilled Decides from how many times the loops go round somewhere, less any that go the other way.
 * @returns {Loop[]}
 */
const outlinesOf = (loops, isFilled) => {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const loop of loops)
    for (const [x, y] of loop) {
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
  const slack = Math.max(right - left, bottom - top) * SLACK
  if (!(slack > 0)) return []
  const vertices = new Vertices(left, top, slack)
  const { points } = vertices
  const edges = splitEdges(loops, vertices)
  if (!edges.length) return []

  /** @type {Map<number, Spoke[]>} */
  const spokes = new Map()
  /** @type {(from: number, to: number, turns: number) => void} */
  const addSpoke = (from, to, turns) => {
    const angle = Math.atan2(points[to][1] - points[from][1], points[to][0] - points[from][0])
    const spoke = { to, angle, turns, inside: false, outside: false }
    const others = spokes.get(from)
    if (others) others.push(spoke)
    else spokes.set(from, [spoke])
  }
  for (const { a, b, turns } of edges) {
    addSpoke(a, b, turns)
    addSpoke(b, a, -turns)
  }
  for (const around of spokes.values()) around.sort((p, q) => p.angle - q.angle)

  const index = new Rows(edges, points, 0)
  /** How many times the loops go round a point, from what's to its left. @type {(v: number) => number} */
  const turnsBefore = (v) => {
    const [x, y] = points[v]
    let total = 0
    for (const { a, b, turns } of index.rows[index.at(y)]) {
      // Its own edges are never to its left, though rounding could put them there.
      if (a === v || b === v) continue
      const [[ax, ay], [bx, by]] = [points[a], points[b]]
      if (ay > y === by > y || ax + ((y - ay) / (by - ay)) * (bx - ax) >= x) continue
      total += by > ay ? -turns : turns
    }
    return total
  }

  // Each group of joined edges starts from its leftmost vertex, as nothing in the group can
  // be to its left. The rest follow by going round each vertex, which keeps them in step.
  const order = [...spokes.keys()].sort((p, q) => points[p][0] - points[q][0] || points[p][1] - points[q][1])
  /** @type {Map<number, number>} How many turns there are just before each vertex's first spoke. */
  const before = new Map()
  for (const start of order) {
    if (before.has(start)) continue
    before.set(start, turnsBefore(start))
    const waiting = [start]
    for (let v = waiting.pop(); v !== undefined; v = waiting.pop()) {
      let turns = /** @type {number} */ (before.get(v))
      for (const spoke of /** @type {Spoke[]} */ (spokes.get(v))) {
        const right = turns
        turns += spoke.turns
        spoke.inside = isFilled(turns)
        spoke.outside = !isFilled(right)
        if (before.has(spoke.to)) continue
        // Its left here is its right from the other end.
        let there = turns
        for (const other of /** @type {Spoke[]} */ (spokes.get(spoke.to))) {
          if (other.to === v) break
          there -= other.turns
        }
        before.set(spoke.to, there)
        waiting.push(spoke.to)
      }
    }
  }

  /** @type {Set<Spoke>} */
  const used = new Set()
  /** @type {(spoke: Spoke) => boolean} */
  const isEdge = (spoke) => spoke.inside && spoke.outside && !used.has(spoke)
  /** @type {Loop[]} */
  const found = []
  for (const start of order) {
    for (const first of /** @type {Spoke[]} */ (spokes.get(start))) {
      /** @type {Loop} */
      const loop = []
      let from = start
      /** @type {Spoke | undefined} */
      let spoke = first
      while (spoke && isEdge(spoke)) {
        used.add(spoke)
        loop.push(points[from])
        const around = /** @type {Spoke[]} */ (spokes.get(spoke.to))
        const back = around.findIndex(({ to }) => to === from)
        from = spoke.to
        spoke = undefined
        // The next one round keeps to the same side, so parts that touch stay separate.
        for (let i = 1; i < around.length && !spoke; i++) {
          const next = around[(back - i + around.length) % around.length]
          if (isEdge(next)) spoke = next
        }
      }
      const simple = dropStraight(loop, slack)
      // Edges that nearly line up can leave slivers between them.
      const around = simple.reduce((sum, [x, y], i) => {
        const [nx, ny] = simple[(i + 1) % simple.length]
        return sum + Math.hypot(nx - x, ny - y)
      }, 0)
      if (simple.length > 2 && Math.abs(doubleArea(simple)) > around * slack * 4) found.push(simple)
    }
  }
  return found
}

export { outlinesOf }
