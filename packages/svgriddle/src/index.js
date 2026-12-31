/**
 * @typedef {Object} Bounds
 *   A rectangle, by its edges.
 * @property {number} x0 Left.
 * @property {number} y0 Top.
 * @property {number} x1 Right.
 * @property {number} y1 Bottom.
 */

/**
 * @typedef {Object} Primitive
 *   What {@link segment} and {@link arc} return. Pass it to `add`; its other
 *   contents aren't part of the API.
 * @property {boolean} arc Whether it's curved.
 */

/**
 * @typedef {Object} GridParam
 *   One adjustable value of a grid, with what you need to build a control for it.
 * @property {string} key The grid property it sets.
 * @property {string} label Name to show.
 * @property {number} default Used when a grid leaves the value out.
 * @property {number} min Suggested minimum. Not enforced.
 * @property {number} max Suggested maximum. Not enforced.
 * @property {number} step Suggested step. A step of 1 means whole numbers.
 * @property {string} unit `mm`, `rad`, or empty for a count.
 */

/**
 * @typedef {Object} SquareGrid
 *   A grid of squares or rectangles.
 * @property {"square"} type The kind of grid.
 * @property {number} cellWidth Distance between lines, across the grid.
 * @property {number} cellHeight Distance between lines, down the grid.
 * @property {number} rotation Radians, clockwise on screen.
 * @property {number} [x] Centre. Leave it out for the middle of the page.
 * @property {number} [y] Centre. Leave it out for the middle of the page.
 */

/**
 * @typedef {Object} TriangularGrid
 *   A grid of equilateral triangles.
 * @property {"triangular"} type The kind of grid.
 * @property {number} side Length of a triangle's side.
 * @property {number} rotation Radians, clockwise on screen.
 * @property {number} [x] Centre. Leave it out for the middle of the page.
 * @property {number} [y] Centre. Leave it out for the middle of the page.
 */

/**
 * @typedef {Object} HexagonalGrid
 *   A grid of regular hexagons.
 * @property {"hexagonal"} type The kind of grid.
 * @property {number} side Length of a hexagon's side.
 * @property {number} rotation Radians, clockwise on screen.
 * @property {number} [x] Centre. Leave it out for the middle of the page.
 * @property {number} [y] Centre. Leave it out for the middle of the page.
 */

/**
 * @typedef {Object} ConcentricGrid
 *   Circles that share a centre.
 * @property {"concentric"} type The kind of grid.
 * @property {number} rings Whole number of gaps between circles.
 * @property {number} spacing Distance between circles.
 * @property {number} inner Radius of the innermost circle. At 0 there's only a centre point, which isn't drawn.
 * @property {number} [x] Centre. Leave it out for the middle of the page.
 * @property {number} [y] Centre. Leave it out for the middle of the page.
 */

/**
 * @typedef {Object} PolarGrid
 *   Concentric circles divided by spokes.
 * @property {"polar"} type The kind of grid.
 * @property {number} rings Whole number of gaps between circles.
 * @property {number} spacing Distance between circles.
 * @property {number} inner Radius of the innermost circle, where the spokes start.
 * @property {number} spokes Whole number of spokes.
 * @property {number} rotation Radians, clockwise on screen.
 * @property {number} [x] Centre. Leave it out for the middle of the page.
 * @property {number} [y] Centre. Leave it out for the middle of the page.
 */

/**
 * @typedef {{[key: string]: any, type: string, x?: number, y?: number}} CustomGrid
 *   A grid of your own type, listed in `types`, with any other values it needs. Keep them JSON-safe if you save it.
 */

/**
 * @typedef {SquareGrid | TriangularGrid | HexagonalGrid | ConcentricGrid | PolarGrid | CustomGrid} Grid
 *   Any grid: a plain, JSON-safe object. Properties the library doesn't know are ignored.
 */

/**
 * @callback BuildGrid
 *   Draws a custom grid. Call `add` with each {@link segment} and {@link arc}. It's
 *   fine to go past `bounds`, because everything is clipped to them.
 * @param {any} grid Your grid object, with `x`, `y` and the defaults from `params` filled in.
 * @param {Bounds} bounds The page inside its margins.
 * @param {(primitive: Primitive) => void} add
 * @returns {void}
 */

/**
 * @typedef {Object} GridType
 *   A custom kind of grid.
 * @property {BuildGrid} build Draws the grid.
 * @property {GridParam[]} [params] Fills in missing values, and checks that the rest are finite numbers.
 */

/**
 * @typedef {Object} Options
 *   The page and limits. Lengths can be in any unit, though the defaults suit millimetres.
 * @property {number} width Page width.
 * @property {number} height Page height.
 * @property {number} [margin=0] Space to leave empty around the page's edge.
 * @property {number} [tolerance=0.0001] Points closer than this become one vertex.
 * @property {number} [maxPrimitives=60000] Most lines and arcs one grid may make before {@link TooDenseError}.
 * @property {number} [maxVertices=100000] Most vertices the combined grid may have before {@link TooDenseError}.
 * @property {Record<string, GridType>} [types] Custom kinds of grid, by the `type` their objects use.
 */

/**
 * @typedef {Object} Circle
 *   A circle inside a cell or a merged shape.
 * @property {[number, number]} centre Its middle.
 * @property {number} radius Distance from its middle to its edge.
 */

/**
 * @typedef {Object} Shape
 *   Several cells joined into one area. It isn't one of the grid's cells, so it has no `id`.
 * @property {number} area With any holes taken out.
 * @property {Bounds} bounds The smallest rectangle around all of it.
 * @property {[number, number]} point A point inside, clear of the edges and holes.
 * @property {[number, number]} centroid Its balance point, for sorting or gradients. Unlike `point`, it can be outside a curved or hollow one.
 * @property {() => string} path SVG path data for its outlines and holes. Fill it with `fill-rule="evenodd"`.
 * @property {(x: number, y: number) => boolean} contains Whether a point is inside, and not in a hole.
 * @property {(flatness?: number) => Array<Array<[number, number]>>} polygons Every outline and hole, as lists of points. Outlines run clockwise on screen, and holes the other way. Arcs become straight lines that stray from the curve by at most `flatness`, 0.1 by default.
 * @property {() => Circle} inscribedCircle The largest circle that fits inside. It isn't kept, so save it if you need it again.
 */

/**
 * @typedef {Object} Cell
 *   One enclosed region of a combined grid.
 * @property {number} id Its index in `cells`. It changes whenever the grids do, so save `point` instead.
 * @property {number} area With any holes taken out.
 * @property {Bounds} bounds The smallest rectangle around it.
 * @property {[number, number]} point A point inside, clear of the edges and holes.
 * @property {[number, number]} centroid Its balance point, for sorting or gradients. Unlike `point`, it can be outside a curved or hollow one.
 * @property {() => string} path SVG path data, holes included. Fill it with `fill-rule="evenodd"`.
 * @property {() => Vertex[]} vertices The vertices on its edges, in order round the outline and then any holes. It includes those part-way along a side, where another cell's line ends.
 * @property {() => Cell[]} neighbours The cells that share an edge with this one, including across a hole's edge. Touching at a corner doesn't count.
 * @property {(x: number, y: number) => boolean} contains Whether a point is inside the cell, and not in a hole.
 * @property {(flatness?: number) => Array<Array<[number, number]>>} polygons The outline, then any holes, as lists of points. Arcs become straight lines that stray from the curve by at most `flatness`, 0.1 by default. The first point isn't repeated at the end.
 * @property {() => Circle} inscribedCircle The largest circle that fits inside. It isn't kept, so save it if you need it again.
 */

/**
 * @typedef {Object} Vertex
 *   A point where lines meet or end.
 * @property {number} x Distance from the page's left edge.
 * @property {number} y Distance from the page's top edge.
 * @property {() => Cell[]} cells The cells that meet here, clockwise on screen.
 * @property {() => Vertex[]} neighbours The vertices that an edge joins to this one, clockwise on screen.
 */

/**
 * @typedef {Object} Edge
 *   One piece of line between two vertices.
 * @property {number} id Its index in `edges`. It changes whenever the grids do.
 * @property {Vertex[]} ends The vertices at its start and end. Both are the same for a circle that meets one vertex, and there are none for a circle that nothing touches.
 * @property {number} length Its length, along the curve for an arc.
 * @property {[number, number]} midpoint The point halfway along it.
 * @property {Grid | null} grid The grid it came from, as you passed it to {@link combine}, or null for the page's own edges. Where lines overlap it's the first grid, or the page.
 * @property {() => Cell[]} cells The cells on either side: two, or one at the page's edge or for a loose end.
 * @property {() => string} path SVG path data for it.
 * @property {(flatness?: number) => StrokeLine} line The edge as points. Arcs become straight lines that stray from the curve by at most `flatness`, 0.1 by default.
 */

/**
 * @typedef {Object} SnapOptions
 *   What to snap to, and from how far.
 * @property {number} maxDistance The furthest anything can be, in page units.
 * @property {ReadonlyArray<"vertex" | "midpoint" | "centre" | "edge">} [to] What to look for: everything by default. `"midpoint"` is the middle of an edge, and `"centre"` a cell's `centroid`.
 */

/**
 * @typedef {Object} Snap
 *   The closest thing to a point.
 * @property {"vertex" | "midpoint" | "centre" | "edge"} type What it is.
 * @property {[number, number]} point Where to snap to.
 * @property {number} distance How far away that is.
 * @property {Vertex | Edge | Cell} target The vertex itself, the edge for `"midpoint"` and `"edge"`, or the cell for `"centre"`.
 */

/**
 * @typedef {Object} CellsInOptions
 *   Which cells count as in a rectangle.
 * @property {boolean} [whole=false] Leaves out cells that are only partly in it.
 */

/**
 * @typedef {Object} StrokeOptions
 *   Which lines to leave out.
 * @property {boolean} [frame=true] Whether to include the border round the page.
 */

/**
 * @typedef {Object} StrokeLine
 *   One pen stroke, as points.
 * @property {Array<[number, number]>} points The points in drawing order. A closed stroke doesn't repeat its first point at the end.
 * @property {boolean} closed Whether the stroke returns to its first point.
 */

/**
 * @typedef {Object} CombinedGrid
 *   Grids overlaid into one set of cells.
 * @property {Cell[]} cells Every enclosed region.
 * @property {Vertex[]} vertices Every point where lines meet or end.
 * @property {Edge[]} edges Every piece of line between two vertices. No line is there twice, even where grids overlap.
 * @property {(x: number, y: number) => Cell | null} cellAt The cell at a point, or null when it's off the page or in the margin.
 * @property {(area: Bounds, options?: CellsInOptions) => Cell[]} cellsIn The cells at least partly in a rectangle. Its corners can be either way round.
 * @property {(points: ReadonlyArray<readonly [number, number]>) => Cell[]} cellsAlong The cells that a line of points passes through, in order. Each is listed once.
 * @property {(x: number, y: number, options: SnapOptions) => Snap | null} snap The closest thing to a point, or null when nothing is in range. An edge only wins when nothing else is in range.
 * @property {(cells: Iterable<Cell>) => Shape} merge Joins cells into one shape, without the lines between them. The cells don't have to touch. Throws a `RangeError` when there are none, and a `TypeError` for another grid's cells.
 * @property {() => string} path SVG path data for every line, page edges included. Best for showing the grid on screen.
 * @property {(chosen?: Iterable<Cell | Edge>, options?: StrokeOptions) => string[]} strokes The lines joined into long strokes for a pen plotter, one path data string each. No line is drawn twice. Pass cells to get only their edges, or the edges themselves.
 * @property {(chosen?: Iterable<Cell | Edge>, flatness?: number, options?: StrokeOptions) => StrokeLine[]} strokeLines The same strokes as lists of points, for code that works on points. Arcs become straight lines that stray from the curve by at most `flatness`, 0.1 by default.
 */

export { combine, gridPath } from "./combine.js"
export { square, triangular, hexagonal, concentric, polar } from "./grids.js"
export { gridParams } from "./params.js"
export { segment, arc } from "./geometry.js"
export { TooDenseError } from "./errors.js"
