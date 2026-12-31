# Insetting

`inset` shrinks a shape by the same distance all the way round. {.lead}

Use it to leave a gap between neighbours, or to keep a thick pen inside the lines. The thin line is the original star. Below 0, the shape grows instead.

<Example src="cutout/inset" label="A star with a hole in it, and the same shape made smaller or larger" />

<<< @/cutout/examples/inset.js

## What happens to the shape

- **Holes** get larger as the shape shrinks.
- **It can split.** A shape with a narrow part becomes two when the part closes up.
- **It can vanish.** You get an empty list once nothing is left, which is still a shape, so `hatch` and `clip` accept it.
- **Corners** that point outwards stay sharp as it shrinks. Those that point into the shape become round, so the gap is the same everywhere. When it grows, it's the other way round.

Round corners are made of short lines that stray from the true curve by about 0.01, which suits millimetres.

## Leave room for the pen

A pen draws half its width either side of a line. Shrink the shape by that much, so the ink stops at the edge:

```js
hatch(inset(shape, penWidth / 2), { spacing: penWidth })
```

## Separate a grid's cells

```js
const tiles = grid.cells.map((cell) => inset(cell.polygons(), 0.5))
```

Each cell shrinks on its own, which leaves a gap of 1 between neighbours.

## Even gaps inside each other

Inset the same shape again and again for rings that follow its edge:

```js
const rings = [1, 2, 3, 4, 5].flatMap((step) => inset(shape, step * 2))
```

To shape, space or vary rings, use [Contourist](/contourist/), which is made for it.
