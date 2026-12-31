# Roadmap

What might come next. Nothing here is available yet, and the names may change. {.lead}

For new packages, see the [Pencilcase roadmap](/roadmap).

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
