# Pen plotting

`strokes()` joins a grid's lines into long strokes, so the pen lifts less often. {.lead}

Move the slider to follow the pen.

<Example src="svgriddle/strokes" label="A grid drawn one stroke at a time" />

<<< @/svgriddle/examples/strokes.js

## Strokes or path

`path()` lists each grid's lines as they were made. That suits the screen, but lines shared by two grids are there twice.

`strokes()` returns one path string for each stroke. No line is drawn twice, even where grids overlap. At a junction, a stroke goes straight on where it can.

## Draw only some cells

Pass cells to get only their edges. An edge shared by two of them is drawn once:

```js
const small = grid.cells.filter((cell) => cell.area < 40)
grid.strokes(small)
```

## Get points instead

`strokeLines()` returns the same strokes as points, for code that works on points rather than paths. Each has its `points`, and `closed` says whether it returns to the first one:

```js
for (const { points, closed } of grid.strokeLines()) {
  // points is [[x, y], [x, y], …]
}
```

Arcs become short straight lines that stray from the curve by at most 0.1. Pass a smaller `flatness` for smoother curves, after the cells:

```js
grid.strokeLines(small, 0.02)
grid.strokeLines(undefined, 0.02) // every line
```

## Set the size

Use millimetres for `width`, `height` and the `viewBox`, and put `mm` on the SVG's size:

```js
`<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">`
```

## Order

Strokes aren't sorted to shorten the travel between them. [Penup](/penup/) does that, and writes the file for you:

```js
import { plan } from "@liamegan1/penup"

const plot = plan([{ name: "grid", lines: grid.strokeLines() }], { width: 210, height: 297 })
plot.toSVG()
```
