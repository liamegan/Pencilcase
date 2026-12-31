# svgriddle

Overlays grids and works out every cell, edge and vertex.

```js
import { combine, concentric, gridPath, hexagonal, polar, square, triangular } from "svgriddle"

const page = { width: 210, height: 297, margin: 15 }
const grid = combine([square({ cellWidth: 20, cellHeight: 20, rotation: 0.2 }), polar({ spokes: 12 })], page)
```

## Grids

Plain JSON-safe objects. Each also takes `x` and `y`, its centre, which is the page's middle by default.

| Function | Options |
| --- | --- |
| `square` | `cellWidth`, `cellHeight`, `rotation` |
| `triangular`, `hexagonal` | `side`, `rotation` |
| `concentric` | `rings`, `spacing`, `inner` |
| `polar` | `rings`, `spacing`, `inner`, `spokes`, `rotation` |

`gridParams[type]` lists each one's defaults and slider ranges. For your own kind, pass `types: { name: { build, params } }` in the page options, and call `add(segment(…))` or `add(arc(…))` in `build(grid, bounds, add)`.

## The combined grid

The page's edges count as lines, so cells always tile the page inside its margin.

| Member | Gives you |
| --- | --- |
| `cells`, `vertices`, `edges` | Everything, as lists |
| `cellAt(x, y)` | A cell, or null |
| `cellsIn({ x0, y0, x1, y1 }, { whole })` | Cells in a box, partly in by default |
| `cellsAlong(points)` | Cells a brush stroke passes through, in order |
| `snap(x, y, { maxDistance, to })` | `{ type, point, distance, target }` or null. `maxDistance` is required |
| `merge(cells)` | One shape without the inner lines. Throws when given no cells |
| `path()` | Path data for the screen. Lines shared by two grids are there twice |
| `strokeLines(chosen, flatness, { frame })` | Points for plotting, nothing twice. **Use this for Penup, Cutout and Easel** |
| `strokes(chosen, { frame })` | The same as path data strings |

`chosen` is cells or edges, or left out for everything. `frame: false` leaves out the page border.

- **Cell:** `id`, `area`, `bounds`, `point` (always inside), `centroid` (may be outside), `path()`, `polygons(flatness)`, `contains(x, y)`, `neighbours()`, `vertices()`, `inscribedCircle()`.
- **Merged shape:** the same, without `id`, `neighbours()` and `vertices()`.
- **Vertex:** `x`, `y`, `cells()`, `neighbours()`.
- **Edge:** `ends`, `length`, `midpoint`, `cells()`, `grid`, `path()`, `line(flatness)`.

`cell.polygons()` is a shape as it is, for every package that takes one. Fill `path()` with `fill-rule="evenodd"`.

## Patterns

A pen for each grid. `edge.grid` is the object you passed to `combine`:

```js
const squares = square()
const circles = polar()
const both = combine([squares, circles], page)
const linesOf = (one) => both.strokeLines(both.edges.filter((edge) => edge.grid === one))
```

Keep a drawing when grids change. Cells and `id`s are remade by every `combine`, so save points:

```js
const saved = chosen.map((cell) => cell.point)
const found = saved.map(([x, y]) => grid.cellAt(x, y)).filter(Boolean)
```

- **While dragging a grid**, show `gridPath(moving, page)` and `combine` once it settles.
- **Too fine:** `combine` throws `TooDenseError`. Catch it wherever a slider sets the spacing.
