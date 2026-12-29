# Shapes

A shape can come from polygons or from pixels. Contourist doesn't draw any itself. {.lead}

## From polygons

[`fromPolygons`](/contourist/api/functions/fromPolygons) takes lists of points in page units. A polygon inside another cuts a hole in it:

```js
const frame = fromPolygons([
  [[20, 20], [180, 20], [180, 180], [20, 180]],
  [[60, 60], [140, 60], [140, 140], [60, 140]],
])
```

Whatever runs off the page is cut off at its edge.

## From a canvas

[`fromImageData`](/contourist/api/functions/fromImageData) takes pixels, which covers everything a canvas can draw. The shape is wherever the picture is opaque.

For text, draw it at a high resolution and let it be scaled to the page:

```js
const canvas = document.createElement("canvas")
canvas.width = 2100
canvas.height = 2970
const c = canvas.getContext("2d")
c.font = "900 900px Georgia, serif"
c.textAlign = "center"
c.textBaseline = "middle"
c.fillText("LGE", 1050, 1485)

const shape = fromImageData(c.getImageData(0, 0, canvas.width, canvas.height))
```

Use `c.fill(new Path2D(d))` for SVG path data, and `c.drawImage()` for an image or a whole SVG file.

::: tip
Leave antialiasing on. Contourist reads the soft edge to place lines between pixels, so hard edges give rougher lines.
:::

The picture fills the page unless you say where it goes, and it's stretched if the proportions differ:

```js
fromImageData(pixels, { x: 30, y: 30, width: 150, height: 150 })
```

If the picture has no transparency, `inside` decides how much each pixel counts. This picks out dark ink on white paper:

```js
fromImageData(pixels, { inside: (r, g, b) => 1 - (r + g + b) / 765 })
```

## From SVGriddle

A cell's `polygons()` fit straight in. Here every cell of a grid has rings of its own:

<Example src="contourist/cells" label="A grid where each cell is filled with its own rings" />

<<< @/contourist/examples/cells.js

## From your own data

[`fromCoverage`](/contourist/api/functions/fromCoverage) takes one number per pixel, from 0 outside to 1 inside. Use it for generated shapes, or in a worker.
