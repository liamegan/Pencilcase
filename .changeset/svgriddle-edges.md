---
"svgriddle": minor
---

- Add `grid.edges`. Each edge has its `ends`, `length`, `midpoint`, `cells()` and the `grid` it came from, and `strokes()` and `strokeLines()` can take edges as well as cells.
- Add `grid.snap()`, `grid.cellsIn()` and `grid.cellsAlong()`, for snapping, box selection and brushes.
- Add `vertex.cells()`, `vertex.neighbours()`, `cell.vertices()` and `centroid`.
- Add `{ frame: false }` to `strokes()` and `strokeLines()`, which leaves out the border round the page.
