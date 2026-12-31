# Merging cells

`grid.merge(cells)` joins cells into one shape, without the lines between them. {.lead}

Click cells to add them to the shape or take them out.

<Example src="svgriddle/merge" label="A grid with some of its cells joined into one outlined shape" />

<<< @/svgriddle/examples/merge.js

Use it for a clean silhouette, or to run artwork across several cells without a break at each line.

## What you get

A merged shape has most of what a [cell](/svgriddle/cells/working-with-cells#describe-a-cell) does: `path()`, `area`, `bounds`, `point`, `centroid`, `contains()`, `polygons()` and `inscribedCircle()`.

It isn't one of the grid's cells, so it has no `id`, `neighbours()` or `vertices()`, and `cellAt()` still finds the original cells.

You need at least one cell. With none, `merge` throws a `RangeError`.

## Separate parts and holes

The cells don't have to touch. Separate groups give one shape with several outlines, and so do cells that only meet at a corner. Cells left out of the middle become holes.

`polygons()` gives you every outline and hole in one list. Outlines run clockwise on screen and holes run the other way, if you need to tell them apart. Most code doesn't: fill `path()` with `fill-rule="evenodd"`, or give the points to [Cutout](/cutout/) as they are.

```js
hatch(grid.merge(cells).polygons(), { spacing: 2 })
```

## Plot its outline

Close each loop to make it a line for [Penup](/penup/) or [Easel](/easel/):

```js
const outline = shape.polygons().map((points) => ({ points, closed: true }))
```

## Save one

Save the `point` of each cell that went into it, then find them and merge them again:

```js
const saved = cells.map((cell) => cell.point)

// after the grids change
const found = saved.map(([x, y]) => grid.cellAt(x, y)).filter(Boolean)
const shape = found.length ? grid.merge(found) : null
```

The shape's own `point` doesn't say which cells it was made from.

## Merge other shapes

This only works on cells from one grid. To join any shapes, including cells from different grids, use [Cutout's `merge`](/cutout/guides/merging).
