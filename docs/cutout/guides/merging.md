# Merging

`merge` joins shapes into one, without the lines between them. {.lead}

<Example src="cutout/merge" label="Some of a grid's cells joined into one shape, then hatched and outlined" />

<<< @/cutout/examples/merge.js

It takes a list of [shapes](/cutout/guides/shapes) and gives you one back, so you can hatch it, clip with it, inset it or draw its outline.

```js
merge([circle, star]) // where each is a shape: a list of loops
merge(cells.map((cell) => cell.polygons())) // SVGriddle's cells
```

- **Shapes that overlap or share an edge** become one outline.
- **Shapes that don't touch**, or only meet at a corner, stay as separate outlines in the same shape.
- **A shape's own holes** stay open, unless another shape covers them.

For cells of one grid, SVGriddle's own [`grid.merge`](/svgriddle/cells/merging) does the same, and keeps curves as true curves in SVG paths.

## Draw the result

A shape is a list of loops, so close each one to draw it as lines:

```js
const outline = shape.map((points) => ({ points, closed: true }))
```

Outlines run clockwise on screen and holes run the other way, if you need to tell them apart.

## When you don't need it

To hatch or clip with several cells of a grid, you can put their loops in one list, as in [Shapes](/cutout/guides/shapes#from-svgriddle). Merge them when you want the outline, or when the shapes overlap, as overlapping loops in one shape cut holes instead.
