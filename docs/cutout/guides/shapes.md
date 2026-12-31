# Shapes

A shape is a list of loops, so it can have holes and separate parts. {.lead}

```js
const shape = [
  [[20, 20], [190, 20], [190, 270], [20, 270]], // the outline
  [[60, 60], [150, 60], [150, 120], [60, 120]], // a hole
]
```

Where loops overlap they cut holes in each other, as with SVG's `fill-rule="evenodd"`. It doesn't matter which way round each one goes, or whether it repeats its first point at the end.

Curves have to be made of short straight lines.

## From SVGriddle

A cell's `polygons()` is a shape as it is, holes included:

```js
hatch(cell.polygons(), { spacing: 2 })
```

Put several cells together to treat them as one shape. Lines carry on from one cell to the next, without a cut between them:

```js
const cells = grid.cells.filter((cell) => cell.area > 40)
const shape = cells.flatMap((cell) => cell.polygons())
```

## From Contourist

Closed lines are loops too, so you can hatch the space inside a ring:

```js
const drawing = trace(fromPolygons(shape), { width: 210, height: 297, spacing: 3 })
const ring = drawing.lines.filter((line) => line.step === 1)

hatch(ring, { spacing: 2 })
```

Leave out `gaps`, `length` and `wobble` for this, as an open line has no inside. If all you want is a smaller shape, [`inset`](/cutout/guides/insetting) is simpler and more exact.
