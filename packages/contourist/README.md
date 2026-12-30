# Contourist

Turn any shape into lines, then draw along them. Contourist makes contour rings, waves, spirals, hatching and skeletons, and every line it gives you is a surface for letters, shapes and other lines.

It runs in Node and browsers, doesn't touch the DOM, and has no dependencies.

```js
import { fromPolygons, trace } from "contourist"

const shape = fromPolygons([[[30, 40], [180, 60], [150, 240], [50, 220]]])
const drawing = trace(shape, { width: 210, height: 297, spacing: 5 })

drawing.toSVG({ unit: "mm" }) // a whole SVG file
drawing.lines[2].path() // SVG path data for one line

// Something every 4 mm along it, turned to match
for (const { x, y, angle, normal } of drawing.lines[2].every(4)) {
  // …
}
```

## Install

```sh
npm install contourist
```

It ships as ES modules with TypeScript types.

## Set text along the lines

```js
const letters = [..."round and round "]
const widths = letters.map(() => 3) // measure these with your own font

const text = drawing.lines.flatMap((line) =>
  line
    .reversed() // so it reads from the outside
    .place(widths, { repeat: true, maxTurn: 0.9 })
    .map(({ index, transform }) => `<text transform="${transform}">${letters[index]}</text>`)
)
```

Give the text `text-anchor="middle"`. [examples/node.js](examples/node.js) writes a whole file this way. Run it with `pnpm example`.

## Trace text or a picture

Draw it on a canvas, and pass the pixels:

```js
const c = canvas.getContext("2d")
c.font = "900 400px Georgia"
c.fillText("LGE", 100, 600)

trace(fromImageData(c.getImageData(0, 0, canvas.width, canvas.height)), { width: 210, height: 297 })
```

The picture is stretched to fill the page, so give the canvas the same proportions.

## Break lines up with your own rule

```js
trace(shape, {
  width: 210,
  height: 297,
  gaps: { pen: ({ along, size, gaps, wander }) => wander(along / size) > gaps, end: 0.8 },
})
```

## API

| Export | What it does |
| --- | --- |
| `trace(shape, options)` | Draws lines, and returns `lines` and `toSVG(options?)`. |
| `createTracer()` | Gives a `trace` that remembers the slow parts, for sliders and animation. |
| `fromPolygons(polygons)` | A shape from lists of points. Takes [svgriddle](../svgriddle) cells as they are. |
| `fromImageData(image, options?)` | A shape from pixels, such as a canvas. |
| `fromCoverage(coverage, placement?)` | A shape from a number per pixel. |
| `pens` | Ready-made rules for `gaps.pen`. |
| `Line` | The class of every line. Make your own to use its helpers on any points. |

Each line has its `points`, `kind`, `side`, `step`, `distance`, `depth` and `gap`, and these methods:

| Method | What it does |
| --- | --- |
| `at(along)`, `every(spacing)` | Position, tangent, normal, angle and curvature. |
| `point(along, across)`, `nearest(x, y)` | From the line to the page, and back. |
| `place(widths, options?)` | Spaces out letters or shapes. |
| `warp(artwork, options?)` | Bends flat artwork to follow the line. |
| `slice(from, to)`, `offset(across)`, `reversed()` | More lines. |
| `path()` | SVG path data. |

The [docs](https://liamegan.github.io/Pencilcase/contourist/) explain all of this with live examples.

## Development

Contourist lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
```

The docs are in [`docs/contourist`](../../docs/contourist). Run them with `pnpm docs:dev` at the root.

See the [root README](../../README.md#releases) for how to release it.

## Licence

MIT
