import { checkPositive } from "@liamegan1/shared"
import { endOf, startOf } from "./arrangement.js"
import { pointAt, primOf } from "./geometry.js"
import { chainLine, halfEdgesPath } from "./paths.js"

/**
 * @typedef {import("./index.js").Cell} CellShape
 * @typedef {import("./index.js").Edge} EdgeShape
 * @typedef {import("./index.js").Vertex} VertexShape
 * @typedef {import("./arrangement.js").Loop} Loop
 * @typedef {import("./combine.js").Combined} Combined
 */

const DEFAULT_FLATNESS = 0.1

/** @implements {VertexShape} */
class Vertex {
  /** @type {Combined} */
  #grid
  #at

  /**
   * @param {Combined} grid
   * @param {number} at Its index among the arrangement's vertices, which include seams.
   */
  constructor(grid, at) {
    this.#grid = grid
    this.#at = at
    this.x = grid.arrangement.vertices[at].x
    this.y = grid.arrangement.vertices[at].y
  }

  /** The half-edges that leave here, clockwise on screen. */
  get #ring() {
    const { arrangement, leaving } = this.#grid
    const start = leaving[this.#at]
    /** @type {Loop} */
    const ring = []
    if (start < 0) return ring
    let h = start
    do {
      ring.push(h)
      h = arrangement.next[h ^ 1]
    } while (h !== start)
    return ring.reverse()
  }

  /** @returns {CellShape[]} */
  cells() {
    const { owners, cells } = this.#grid
    const ids = new Set(this.#ring.map((h) => owners[h]))
    ids.delete(-1)
    return [...ids].map((id) => cells[id])
  }

  neighbours() {
    const { arrangement, corners } = this.#grid
    const found = new Set()
    for (const h of this.#ring) {
      // A seam only comes between a vertex and itself, round a circle it touches.
      const other = corners[endOf(arrangement.edges, h)]
      if (other && other !== this) found.add(other)
    }
    return [...found]
  }
}

/** @implements {EdgeShape} */
class Edge {
  /** @type {Combined} */
  #grid
  /** One, or two for a circle that's only in pieces because of its seams. @type {Loop} */
  #halves

  /**
   * @param {Combined} grid
   * @param {number} id
   * @param {Loop} halves
   */
  constructor(grid, id, halves) {
    const { edges } = grid.arrangement
    const parts = halves.map((h) => edges[h >> 1])
    this.#grid = grid
    this.#halves = halves
    this.id = id
    this.length = parts.reduce((sum, e) => sum + e.span * (e.arc ? e.r : 1), 0)
    this.grid = grid.sourceOf(parts[0].src)
    const { corners } = grid
    /** @type {VertexShape[]} */
    this.ends = [startOf(edges, halves[0]), endOf(edges, halves[halves.length - 1])].flatMap(
      (v) => corners[v] ?? []
    )
  }

  /** The arrangement's edges that it's made of. */
  get parts() {
    return this.#halves.map((h) => h >> 1)
  }

  /** @returns {[number, number]} */
  get midpoint() {
    const { vertices, edges } = this.#grid.arrangement
    const [first, second] = this.#halves.map((h) => edges[h >> 1])
    const prim = primOf(vertices, first)
    const { x, y } = pointAt(prim, second ? (first.span + second.span) / 2 : first.span / 2)
    return [x, y]
  }

  /** @returns {CellShape[]} */
  cells() {
    const { owners, cells } = this.#grid
    const ids = new Set([owners[this.#halves[0]], owners[this.#halves[0] ^ 1]])
    ids.delete(-1)
    return [...ids].map((id) => cells[id])
  }

  path() {
    return halfEdgesPath(this.#grid.arrangement, this.#halves)
  }

  /** @type {EdgeShape["line"]} */
  line(flatness = DEFAULT_FLATNESS) {
    checkPositive("flatness", flatness)
    return chainLine(this.#grid.arrangement, this.#halves, flatness)
  }
}

/**
 * Every edge, with the pieces of a circle that nothing crosses put back together.
 * @type {(grid: Combined) => Edge[]}
 */
const edgesOf = (grid) => {
  const { vertices, edges } = grid.arrangement
  /** @type {Edge[]} */
  const found = []
  for (let i = 0; i < edges.length; i++) {
    const halves = [i * 2]
    // Both pieces are made one after the other, so the second always follows.
    if (vertices[edges[i].a].seam || vertices[edges[i].b].seam) halves.push(++i * 2)
    found.push(new Edge(grid, found.length, halves))
  }
  return found
}

export { DEFAULT_FLATNESS, Edge, Vertex, edgesOf }
