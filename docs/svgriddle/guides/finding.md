# Finding and snapping

Find the cells in a box or under a brush, or snap to the nearest part of a grid. {.lead}

Move the pointer over the grid. It snaps to anything within 5 units.

<Example src="svgriddle/snap" label="A grid with a dot that snaps to the closest part of it" />

<<< @/svgriddle/examples/snap.js

## Snap to the closest thing

`grid.snap(x, y, options)` returns what's closest, or `null` when nothing is in range:

```js
const found = grid.snap(x, y, { maxDistance: 5 })
if (found) moveTo(found.point)
```

| Member | What it gives you |
| --- | --- |
| `type` | `"vertex"`, `"midpoint"`, `"centre"` or `"edge"` |
| `point` | Where to snap to |
| `distance` | How far away that is |
| `target` | The vertex, the edge or the cell itself |

An edge only wins when nothing else is in range, as some part of an edge is nearly always closest. `"centre"` is a cell's `centroid`, which can be outside a curved or hollow cell.

To look for only some of them, list them in `to`:

```js
grid.snap(x, y, { maxDistance: 5, to: ["vertex", "edge"] })
```

`maxDistance` is in page units. To keep it the same size on screen, divide by the SVG's scale.

## Cells in a box

`grid.cellsIn(area)` returns the cells at least partly in a rectangle. The corners can be either way round, so you can use where a drag started and ended:

```js
const box = { x0: start.x, y0: start.y, x1: end.x, y1: end.y }
grid.cellsIn(box)
grid.cellsIn(box, { whole: true }) // only cells entirely inside
```

## Cells under a brush

A fast brush stroke can jump right over a thin cell. `grid.cellsAlong(points)` returns every cell between the points, in order:

```js
for (const cell of grid.cellsAlong([last, [x, y]])) filled.add(cell)
last = [x, y]
```

All three are quick enough to call as the pointer moves. The first `snap` on a new grid does some extra work, so it takes a little longer.
