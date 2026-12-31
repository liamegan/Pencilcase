import { checkNotNegative, checkNumber, checkFlag, fill, readPoints } from "@liamegan1/shared"
import { Vec2 } from "wtc-math"
import { boundsOf } from "./arrangement.js"
import { clip, intersect, line, locate, mod, primOf, TAU } from "./geometry.js"

/**
 * @typedef {import("./index.js").Bounds} Bounds
 * @typedef {import("./index.js").Cell} Cell
 * @typedef {import("./index.js").Snap} Snap
 * @typedef {import("./index.js").SnapOptions} SnapOptions
 * @typedef {import("./arrangement.js").Edge} ArrangedEdge
 * @typedef {import("./arrangement.js").Vertex} ArrangedVertex
 * @typedef {import("./combine.js").Combined} Combined
 */

/** @type {Array<Snap["type"]>} */
const TARGETS = ["vertex", "midpoint", "centre", "edge"]

/**
 * The closest point of an edge.
 * @type {(vertices: ArrangedVertex[], e: ArrangedEdge, x: number, y: number) => [number, number]}
 */
const nearestOn = (vertices, e, x, y) => {
  const [a, b] = [vertices[e.a], vertices[e.b]]
  if (e.arc) {
    const angle = Math.atan2(y - e.cy, x - e.cx)
    if (mod(angle - e.a0, TAU) <= e.span)
      return [e.cx + e.r * Math.cos(angle), e.cy + e.r * Math.sin(angle)]
    const end = Math.hypot(x - a.x, y - a.y) < Math.hypot(x - b.x, y - b.y) ? a : b
    return [end.x, end.y]
  }
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
  return [a.x + dx * t, a.y + dy * t]
}

/**
 * The closest thing to a point. An edge is always at least as close as its ends, so it only
 * counts when nothing else is in range.
 * @type {(grid: Combined, x: number, y: number, options: SnapOptions) => Snap | null}
 */
const snap = (grid, x, y, options) => {
  const { to } = fill("options", options, { to: TARGETS }, ["maxDistance"])
  const reach = checkNotNegative("maxDistance", options?.maxDistance)
  checkNumber("x", x)
  checkNumber("y", y)
  for (const type of to)
    if (!TARGETS.includes(type))
      throw new RangeError(`to can have ${TARGETS.map((t) => `"${t}"`).join(", ")}, not ${String(type)}.`)

  /** @type {Snap | null} */
  let best = null
  /** @type {(type: any, target: any, point: readonly [number, number]) => void} */
  const offer = (type, target, [px, py]) => {
    const distance = Math.hypot(px - x, py - y)
    if (distance > reach || (best && best.distance <= distance)) return
    best = { type, target, point: [px, py], distance }
  }
  if (to.includes("vertex")) for (const vertex of grid.vertices) offer("vertex", vertex, [vertex.x, vertex.y])
  if (to.includes("midpoint"))
    // A whole circle has no middle to speak of.
    grid.edges.forEach((edge, i) => edge.ends.length && offer("midpoint", edge, grid.midpoints[i]))
  if (to.includes("centre")) grid.cells.forEach((cell, i) => offer("centre", cell, grid.centres[i]))
  if (best || !to.includes("edge")) return best

  const { vertices, edges } = grid.arrangement
  for (const edge of grid.edges)
    for (const part of edge.parts) offer("edge", edge, nearestOn(vertices, edges[part], x, y))
  return best
}

/** @type {(p: Bounds, q: Bounds) => boolean} */
const overlaps = (p, q) => p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1

/** @type {(grid: Combined, area: Bounds, options?: import("./index.js").CellsInOptions) => Cell[]} */
const cellsIn = (grid, area, options) => {
  const { whole } = fill("options", options, { whole: false })
  checkFlag("whole", whole)
  for (const side of /** @type {const} */ (["x0", "y0", "x1", "y1"])) checkNumber(side, area?.[side])
  const { arrangement, tolerance } = grid
  const { vertices, edges, regions } = arrangement
  // Dragging can go in any direction.
  const [x0, x1] = [Math.min(area.x0, area.x1), Math.max(area.x0, area.x1)]
  const [y0, y1] = [Math.min(area.y0, area.y1), Math.max(area.y0, area.y1)]
  if (whole)
    return grid.cells.filter(
      ({ bounds: b }) =>
        b.x0 >= x0 - tolerance && b.y0 >= y0 - tolerance && b.x1 <= x1 + tolerance && b.y1 <= y1 + tolerance
    )

  // Slightly smaller, so a cell that only shares an edge with the rectangle isn't in it.
  const slack = tolerance * 4
  const inner = { x0: x0 + slack, y0: y0 + slack, x1: x1 - slack, y1: y1 - slack }
  const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2]
  const middle = arrangement.findRegion(x, y)
  if (inner.x0 >= inner.x1 || inner.y0 >= inner.y1) return middle < 0 ? [] : [grid.cells[middle]]
  return grid.cells.filter(({ id, bounds }) => {
    if (!overlaps(bounds, inner)) return false
    if (id === middle) return true
    return regions[id].loops.some((loop) =>
      loop.some((h) => clip(primOf(vertices, edges[h >> 1]), inner, tolerance).length > 0)
    )
  })
}

/** @type {(grid: Combined, points: Iterable<readonly [number, number]>) => Cell[]} */
const cellsAlong = (grid, points) => {
  const { arrangement, tolerance } = grid
  const path = readPoints("points", points)
  /** @type {Set<Cell>} */
  const found = new Set()
  /** @type {(x: number, y: number) => void} */
  const visit = (x, y) => {
    const id = arrangement.findRegion(x, y)
    if (id >= 0) found.add(grid.cells[id])
  }
  if (path.length === 1) visit(...path[0])
  for (let i = 1; i < path.length; i++) {
    const [[ax, ay], [bx, by]] = [path[i - 1], path[i]]
    const length = Math.hypot(bx - ax, by - ay)
    if (length <= tolerance) {
      visit(ax, ay)
      continue
    }
    const step = line(new Vec2(ax, ay), new Vec2(bx, by))
    const box = {
      x0: Math.min(ax, bx) - tolerance,
      y0: Math.min(ay, by) - tolerance,
      x1: Math.max(ax, bx) + tolerance,
      y1: Math.max(ay, by) + tolerance,
    }
    const cuts = [0, length]
    arrangement.edges.forEach((e, k) => {
      const own = grid.edgeBounds[k]
      if (own.x0 > box.x1 || own.x1 < box.x0 || own.y0 > box.y1 || own.y1 < box.y0) return
      const prim = primOf(arrangement.vertices, e)
      for (const point of intersect(step, prim, tolerance)) {
        const t = locate(step, point, tolerance)
        if (t >= 0 && locate(prim, point, tolerance) >= 0) cuts.push(t)
      }
    })
    cuts.sort((p, q) => p - q)
    for (let k = 1; k < cuts.length; k++) {
      // Passing through a corner isn't passing through every cell that meets there.
      if (cuts[k] - cuts[k - 1] <= tolerance * 4) continue
      const t = (cuts[k] + cuts[k - 1]) / 2 / length
      visit(ax + (bx - ax) * t, ay + (by - ay) * t)
    }
  }
  return [...found]
}

/** Each edge's own bounds, for finding the few near a line. @type {(grid: Combined) => Bounds[]} */
const edgeBoundsOf = ({ arrangement: { vertices, edges } }) =>
  edges.map((_, i) => boundsOf(vertices, edges, [i * 2]))

export { cellsAlong, cellsIn, edgeBoundsOf, snap }
