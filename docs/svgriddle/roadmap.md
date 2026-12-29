# Roadmap

What might come after version 1. Nothing here is available yet, and the names may change. {.lead}

For new packages, see the [Pencilcase roadmap](/roadmap).

## Combining cells

- **`grid.merge(cells)`** joins cells into one `Shape`, without the lines between them. Use it to draw a clean silhouette, or to run artwork across several cells without a break at each line.

### The `Shape` interface

A `Shape` is any area enclosed by the grid's lines. A merged shape is a `Shape`, and a `Cell` becomes a `Shape` that also has an `id` and `neighbours()`.

| Member | For a merged shape |
| --- | --- |
| `area` | The total area of its cells. |
| `bounds` | The smallest rectangle around all of it. |
| `point` | A point inside, clear of the edges and holes. |
| `path()` | SVG path data for its outlines and holes, to fill with `fill-rule="evenodd"`. |
| `contains(x, y)` | Whether a point is inside, and not in a hole. |
| `polygons(flatness)` | Its outlines and holes as lists of points. |

The methods in [Drawing inside cells](#drawing-inside-cells) would belong to `Shape` too, so they'd work on single cells and merged ones.

- **A merged shape isn't one of the grid's cells.** It has no `id` and isn't in `grid.cells`, and `cellAt()` still returns the original cells.
- **The cells don't have to touch.** Separate groups give one shape with several outlines. `polygons()` returns the outline first and then any holes, so it needs a way to tell several outlines from holes. That isn't decided yet.
- **To save one, save the `point` of each original cell.** Find the cells again with `cellAt()`, then merge them. The shape's own `point` doesn't say which cells went into it.

## Drawing inside cells

These work on merged shapes as well as single cells.

- **`cell.clip(lines)`** keeps only the parts of any artwork that fall inside a cell.
- **`cell.hatch({ angle, spacing })`** returns plotter-ready fill lines, built on `clip`.
- **`cell.inset(distance)`** shrinks a cell, to leave a gap or allow for the pen's width. It's the hardest of these, because a cell can split or vanish as it shrinks.
- **`cell.inscribedCircle()`** finds the largest circle that fits, for placing motifs or labels.

Until then, [Drawing inside cells](/svgriddle/cells/drawing-inside) shows how to do some of this with `polygons()` and `contains()`.

## Points and edges

- **`vertex.cells()`** returns the cells that meet at a vertex, in order around it.
- **`vertex.neighbours()`** returns the vertices joined to it by an edge.
- **`cell.vertices()`** returns a cell's corners in order, without the extra points that `polygons()` adds along curves.
- **`cell.centroid`** is a cell's balance point, for sorting or gradients. Unlike `point`, it can fall outside a curved or hollow cell.
- **`grid.edges`** lists every edge with its ends, its length, the cells on either side and the grid it came from. Use it to style or remove single lines, or to give each grid its own pen.

## Finding and snapping

- **`grid.snap(x, y, { maxDistance, to })`** finds the closest thing to snap to: a vertex, an edge, the midpoint of an edge or the centre of a cell. An edge only wins when none of the others is in range.
- **`grid.cellsIn(bounds)`** returns the cells in a rectangle, for box selection.
- **`grid.cellsAlong(points)`** returns the cells a path passes through, so a fast brush stroke doesn't skip thin ones.

Until then, `cellAt()` finds the cell at any position, and `cell.neighbours()` the cells that share an edge with it.

## Outlines and plotting

- **`grid.strokes(cells, { frame: false })`** leaves out the border around the page.
- **`orderStrokes(strokes)`** reorders and flips strokes, so the pen travels less between them.
