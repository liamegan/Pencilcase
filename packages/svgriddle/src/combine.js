import { checkFlag, checkPositive, fill } from "@liamegan1/shared"
import { frame } from "./geometry.js"
import { buildGrid } from "./grids.js"
import { buildArrangement, contains, mergeRegions, momentsOf, startOf } from "./arrangement.js"
import { largestCircle } from "./circle.js"
import { cellsAlong, cellsIn, edgeBoundsOf, snap } from "./find.js"
import { DEFAULT_FLATNESS, Edge, Vertex, edgesOf } from "./graph.js"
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
 * @typedef {import("./index.js").Edge} EdgeShape
 * @typedef {import("./index.js").Options} Options
 * @typedef {import("./index.js").Shape} Shape
 * @typedef {import("./arrangement.js").Arrangement} Arrangement
 */

// The page's own four sides always come first.
const FRAME_SIDES = 4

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

  /** @returns {[number, number]} */
  get centroid() {
    const { vertices, edges } = this.#arrangement
    const { loops, area, box } = this.#region
    const [x, y] = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2]
    const [mx, my] = momentsOf(vertices, edges, loops, x, y)
    return [x + mx / area, y + my / area]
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

  vertices() {
    const { arrangement, corners } = this.#grid
    const found = new Set()
    for (const h of arrangement.regions[this.id].loops.flat()) {
      const vertex = corners[startOf(arrangement.edges, h)]
      if (vertex) found.add(vertex)
    }
    return [...found]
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
  /** @type {Int32Array | null} */
  #leaving = null
  /** @type {Edge[] | null} */
  #edges = null
  /** @type {Array<[number, number]> | null} */
  #midpoints = null
  /** @type {Array<[number, number]> | null} */
  #centres = null
  /** @type {import("./index.js").Bounds[] | null} */
  #edgeBounds = null
  #sources

  /**
   * @param {Arrangement} arrangement
   * @param {Array<Grid | null>} sources The grid each primitive came from.
   * @param {number} tolerance
   */
  constructor(arrangement, sources, tolerance) {
    this.arrangement = arrangement
    this.#sources = sources
    this.tolerance = tolerance
    this.cells = arrangement.regions.map((_, id) => new Cell(this, id))
    /** The arrangement's vertices, with nothing in place of seams. */
    this.corners = arrangement.vertices.map(({ seam }, at) => (seam ? null : new Vertex(this, at)))
    this.vertices = this.corners.filter((vertex) => vertex !== null)
  }

  /** @type {(src: number) => Grid | null} */
  sourceOf(src) {
    return this.#sources[src]
  }

  // These are only needed by some calls, so they're worked out the first time.
  get edges() {
    return (this.#edges ??= edgesOf(this))
  }

  get midpoints() {
    return (this.#midpoints ??= this.edges.map(({ midpoint }) => midpoint))
  }

  get centres() {
    return (this.#centres ??= this.cells.map(({ centroid }) => centroid))
  }

  get edgeBounds() {
    return (this.#edgeBounds ??= edgeBoundsOf(this))
  }

  /** A half-edge that leaves each vertex, or -1. */
  get leaving() {
    if (this.#leaving) return this.#leaving
    const { vertices, edges } = this.arrangement
    const leaving = new Int32Array(vertices.length).fill(-1)
    edges.forEach(({ a, b }, i) => {
      leaving[a] = i * 2
      leaving[b] = i * 2 + 1
    })
    this.#leaving = leaving
    return leaving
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

  /**
   * @param {Iterable<CellShape | EdgeShape>} [chosen]
   * @param {import("./index.js").StrokeOptions} [options]
   * @returns {number[]}
   */
  edgeIds(chosen, options) {
    const { frame } = fill("options", options, { frame: true })
    checkFlag("frame", frame)
    const { edges, regions } = this.arrangement
    /** @type {Set<number>} */
    const ids = new Set(chosen ? [] : edges.keys())
    const cells = []
    for (const item of chosen ?? []) {
      if (!(item instanceof Edge)) cells.push(/** @type {CellShape} */ (item))
      else if (this.edges[item.id] !== item)
        throw new TypeError("Strokes can only be made from this grid's own edges.")
      else for (const part of item.parts) ids.add(part)
    }
    for (const id of this.idsOf("Strokes", cells))
      for (const loop of regions[id].loops) for (const h of loop) ids.add(h >> 1)
    return frame ? [...ids] : [...ids].filter((id) => edges[id].src >= FRAME_SIDES)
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
  const each = grids.map((grid) => buildGrid(grid, resolved))
  const prims = [...frame(resolved.bounds), ...each.flat()]
  const sources = [
    ...Array(FRAME_SIDES).fill(null),
    ...each.flatMap((own, i) => own.map(() => grids[i])),
  ]
  const arrangement = buildArrangement(prims, resolved)
  const combined = new Combined(arrangement, sources, resolved.tolerance)
  return {
    cells: combined.cells,
    vertices: combined.vertices,
    get edges() {
      return combined.edges
    },
    cellAt: (x, y) => combined.cells[arrangement.findRegion(x, y)] ?? null,
    cellsIn: (area, options) => cellsIn(combined, area, options),
    cellsAlong: (points) => cellsAlong(combined, points),
    snap: (x, y, options) => snap(combined, x, y, options),
    merge: (cells) => combined.merge(cells),
    path: () => primitivesPath(prims),
    strokes: (chosen, options) =>
      chainEdges(arrangement, combined.edgeIds(chosen, options)).map((chain) =>
        halfEdgesPath(arrangement, chain)
      ),
    strokeLines: (chosen, flatness = DEFAULT_FLATNESS, options) => {
      checkPositive("flatness", flatness)
      return chainEdges(arrangement, combined.edgeIds(chosen, options)).map((chain) =>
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

export { Combined, combine, gridPath }
