# Drawing inside cells

Get a cell's shape as points, and use it to hatch, scatter or clip your own artwork. {.lead}

<Example src="svgriddle/hatch" label="Every cell hatched at its own angle" />

## Points

`polygons()` returns a list of loops: the outline first, then any holes. Each loop is a list of `[x, y]` points, without the first one repeated at the end.

```js
const [outline, ...holes] = cell.polygons()
```

Curves become short straight lines. They stray from the true curve by at most 0.1 page units, or whatever you pass:

```js
cell.polygons(0.01) // smoother, with more points
```

## Hatching and clipping

[Cutout](/cutout/) takes a cell's points. It fills the cell with lines, or cuts your own lines to fit, and leaves holes empty:

```js
import { clip, hatch } from "@liamegan1/cutout"

hatch(cell.polygons(), { spacing: 1.6, angle: 0.7 })
clip(lines, cell.polygons())
```

The example at the top hatches every cell:

<<< @/svgriddle/examples/hatch.js

## Leaving a gap

Cutout's [`inset`](/cutout/guides/insetting) shrinks a cell by an even distance, to leave a gap or allow for the pen's width:

```js
inset(cell.polygons(), 0.5)
```

## The largest circle

`inscribedCircle()` finds the largest circle that fits, with a `centre` and a `radius`. It's a good place for a motif or a label, as it's as far as you can get from the edges.

<Example src="svgriddle/circles" label="The largest circle that fits in each cell of a grid, made slightly smaller" />

<<< @/svgriddle/examples/circles.js

It's worked out each time you call it, so save it if you need it again.

## Scattering

Use `bounds` to pick points and `contains` to keep the ones inside:

```js
const { x0, y0, x1, y1 } = cell.bounds
const dots = []
for (let i = 0; i < 200; i++) {
  const x = x0 + Math.random() * (x1 - x0)
  const y = y0 + Math.random() * (y1 - y0)
  if (cell.contains(x, y)) dots.push([x, y])
}
```

For evenly spread points, or circles that fit together, give the cell's `polygons()` to [Scatter](/scatter/).

## Clipping on screen

In an SVG on screen, a cell's path works as a `clipPath`:

```js
`<clipPath id="cell"><path d="${cell.path()}" clip-rule="evenodd" /></clipPath>
<image href="photo.jpg" clip-path="url(#cell)" />`
```

Plotters ignore clip paths and draw everything, so [cut the lines](#hatching-and-clipping) instead.
