import { checkPositive } from "@liamegan1/shared"
import { frame } from "./geometry.js"
import { buildGrid } from "./grids.js"
import { buildArrangement, contains, mergeRegions } from "./arrangement.js"
import { largestCircle } from "./circle.js"
import {
  primitivesPath,
  halfEdgesPath,
  loopPoints,
  chainLine,
  chainEdges,
} from "./paths.js"
import { resolveOptions } from "./options.js"

/**
 * @typedef {import("./index.js").Cell} CellShape
 * @typedef {import("./index.js").CombinedGrid} CombinedGridShape
 * @typedef {import("./index.js").Grid} Grid
 * @typedef {import("./index.js").Options} Options
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {import("./arrangement.js").Arrangement} Arrangement
 */

const DEFAULT_FLATNESS = 0.1

/** @implements {Shape} */
class Area {
  #arrangement
  #region

  /**
   * @param {Arrangement} arrangement
   * @param {Omit<import("./arrangement.js").Region, "home">} region
   */
  constructor(arrangement, region) {
    this.#arrangement = arrangement
    this.#region = region
    this.area = region.area
    this.bounds = region.box
    this.point = region.point
  }

  path() {
    return this.#region.loops.map((loop) => halfEdgesPath(this.#arrangement, loop)).join("")
  }

  /** @type {Shape["contains"]} */
  contains(x, y) {
    const { vertices, edges } = this.#arrangement
    return contains(vertices, edges, this.#region, x, y)
  }

  /** @type {Shape["polygons"]} */
  polygons(flatness = DEFAULT_FLATNESS) {
    checkPositive("flatness", flatness)
    return this.#region.loops.map((loop) => loopPoints(this.#arrangement, loop, flatness))
  }

  inscribedCircle() {
    const { vertices, edges } = this.#arrangement
    return largestCircle(vertices, edges, this.#region)
  }
}

/** @implements {CellShape} */
class Cell extends Area {
  /** @type {Combined} */
  #grid

  /**
   * @param {Combined} grid
   * @param {number} id
   */
  constructor(grid, id) {
    super(grid.arrangement, grid.arrangement.regions[id])
    this.#grid = grid
    this.id = id
  }

  neighbours() {
    const { arrangement, owners, cells } = this.#grid
    const ids = new Set()
    for (const loop of arrangement.regions[this.id].loops) for (const h of loop) ids.add(owners[h ^ 1])
    // -1 is the outside of the page; the cell itself is across any loose end.
    ids.delete(-1)
    ids.delete(this.id)
    return [...ids].map((id) => cells[id])
  }
}

/** Shared by the cells; `combine` hands out only the public part. */
class Combined {
  /** @type {Int32Array | null} */
  #owners = null

  /** @param {Arrangement} arrangement */
  constructor(arrangement) {
    this.arrangement = arrangement
    this.cells = arrangement.regions.map((_, id) => new Cell(this, id))
  }

  /** The cell on each half-edge's side, or -1. Worked out when first needed. */
  get owners() {
    if (this.#owners) return this.#owners
    const { edges, regions } = this.arrangement
    const owners = new Int32Array(edges.length * 2).fill(-1)
    regions.forEach(({ loops }, id) => {
      for (const loop of loops) for (const h of loop) owners[h] = id
    })
    this.#owners = owners
    return owners
  }

  /**
   * @param {string} what Used in the message.
   * @param {Iterable<CellShape>} chosen
   */
  idsOf(what, chosen) {
    const ids = new Set()
    for (const cell of chosen) {
      if (!cell || this.cells[cell.id] !== cell)
        throw new TypeError(`${what} can only be made from this grid's own cells.`)
      ids.add(cell.id)
    }
    return ids
  }

  /** @param {Iterable<CellShape>} chosen */
  merge(chosen) {
    const ids = this.idsOf("Merged shapes", chosen)
    if (!ids.size) throw new RangeError("merge needs at least one cell.")
    return new Area(this.arrangement, mergeRegions(this.arrangement, ids))
  }

  /** @param {Iterable<CellShape>} [chosen] */
  edgeIds(chosen) {
    const { edges, regions } = this.arrangement
    if (!chosen) return edges.keys()
    const ids = new Set()
    for (const id of this.idsOf("Strokes", chosen))
      for (const loop of regions[id].loops) for (const h of loop) ids.add(h >> 1)
    return ids
  }
}

/**
 * Overlays grids and works out every vertex and enclosed cell. The edges of the
 * page, inside any margin, count as lines too.
 * @param {Grid[]} grids From {@link square}, {@link polar} and the others, or plain objects of the same shape.
 * @param {Options} options The page, limits and any custom kinds of grid.
 * @returns {CombinedGridShape}
 * @throws {TooDenseError} A {@link TooDenseError} when the grids are too fine to combine.
 * @throws {RangeError} A `RangeError` when a size is zero, negative or not a finite number.
 * @throws {TypeError} A `TypeError` when a grid's type isn't known.
 */
const combine = (grids, options) => {
  const resolved = resolveOptions(options)
  const prims = [
    ...frame(resolved.bounds),
    ...grids.map((grid) => buildGrid(grid, resolved)).flat(),
  ]
  const arrangement = buildArrangement(prims, resolved)
  const combined = new Combined(arrangement)
  return {
    cells: combined.cells,
    vertices: arrangement.vertices
      .filter((vertex) => !vertex.seam)
      .map(({ x, y }) => ({ x, y })),
    cellAt: (x, y) => combined.cells[arrangement.findRegion(x, y)] ?? null,
    merge: (cells) => combined.merge(cells),
    path: () => primitivesPath(prims),
    strokes: (cells) =>
      chainEdges(arrangement, combined.edgeIds(cells)).map((chain) =>
        halfEdgesPath(arrangement, chain)
      ),
    strokeLines: (cells, flatness = DEFAULT_FLATNESS) => {
      checkPositive("flatness", flatness)
      return chainEdges(arrangement, combined.edgeIds(cells)).map((chain) =>
        chainLine(arrangement, chain, flatness)
      )
    },
  }
}

/**
 * SVG path data for one grid on its own, clipped to the page. It doesn't combine
 * anything, so it's quick enough to call while a grid is being dragged.
 * @param {Grid} grid
 * @param {Options} options The same options you give {@link combine}.
 * @returns {string} Empty when no part of the grid is on the page.
 * @throws {TooDenseError} A {@link TooDenseError} when the grid makes too many lines.
 * @throws {RangeError} A `RangeError` when a size is zero, negative or not a finite number.
 * @throws {TypeError} A `TypeError` when the grid's type isn't known.
 */
const gridPath = (grid, options) => primitivesPath(buildGrid(grid, resolveOptions(options)))

export { combine, gridPath }
