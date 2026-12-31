# SVGriddle

Overlay grids and get the cells. Combine any mix of square, triangular, hexagonal, concentric, polar or custom grids, and SVGriddle works out every vertex, edge and enclosed cell, including cells with holes. It gives you SVG paths, and joined-up strokes for pen plotters.

It runs in Node and browsers, doesn't touch the DOM, and has one dependency: [wtc-math](https://github.com/wethegit/wtc-math).

```js
import { combine, square, polar } from "svgriddle"

const grid = combine([square({ cellWidth: 20, cellHeight: 20 }), polar({ x: 105, y: 148, spokes: 12 })], {
  width: 210,
  height: 297,
})

grid.cellAt(50, 80)?.path() // SVG path data
grid.cells // every enclosed region
grid.strokes() // joined up for a pen plotter
```

## Install

```sh
npm install svgriddle
```

It ships as ES modules with TypeScript types.

## Write an SVG file in Node

```js
import { writeFileSync } from "node:fs"
import { combine, square, polar } from "svgriddle"

const page = { width: 210, height: 297, margin: 15 }
const grid = combine([square(), polar({ spokes: 12 })], page)
const paths = grid.strokes().map((d) => `<path d="${d}"/>`)

writeFileSync(
  "grid.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297"
  fill="none" stroke="#000" stroke-width="0.3">${paths.join("")}</svg>`
)
```

[examples/node.js](examples/node.js) is a longer version. Run it with `pnpm example`.

## Clickable cells in a browser

This page needs no build step. The import map tells the browser where to find both packages.

```html
<svg viewBox="0 0 210 297" fill="none">
  <path id="filled" fill="#2b5fd9" fill-rule="evenodd" />
  <path id="lines" stroke="#8b939c" stroke-width="0.3" />
</svg>

<script type="importmap">
  {
    "imports": {
      "svgriddle": "https://cdn.jsdelivr.net/npm/svgriddle@2/dist/index.js",
      "wtc-math": "https://cdn.jsdelivr.net/npm/wtc-math@1/dist/index.es.js"
    }
  }
</script>
<script type="module">
  import { combine, square, polar } from "svgriddle"

  const grid = combine([square(), polar()], { width: 210, height: 297, margin: 15 })
  const svg = document.querySelector("svg")
  const filled = new Set()

  document.querySelector("#lines").setAttribute("d", grid.path())

  svg.addEventListener("click", (event) => {
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM().inverse()
    )
    const cell = grid.cellAt(x, y)
    if (!cell) return
    if (!filled.delete(cell)) filled.add(cell)
    const d = [...filled].map((c) => c.path()).join("")
    document.querySelector("#filled").setAttribute("d", d)
  })
</script>
```

[examples/browser](examples/browser/index.html) is the same page set up to run from this repo. In this folder, run `pnpm exec vite`, then open `/examples/browser/`.

## API

| Export | What it does |
| --- | --- |
| `combine(grids, options)` | Overlays grids and returns `cells`, `vertices`, `edges`, `cellAt(x, y)`, `cellsIn(area)`, `cellsAlong(points)`, `snap(x, y, options)`, `merge(cells)`, `path()`, `strokes(chosen?, options?)` and `strokeLines(chosen?, flatness?, options?)`. |
| `square()`, `triangular()`, `hexagonal()`, `concentric()`, `polar()` | Describe a grid as a plain, JSON-safe object. |
| `gridPath(grid, options)` | Path data for one grid, without combining. Quick enough to call while dragging. |
| `gridParams` | Each grid's parameters, with defaults, ranges, steps and units, for building controls. |
| `segment()`, `arc()` | The lines and curves a custom grid is made of. |
| `TooDenseError` | Thrown when the grids are too fine to combine. |

Each cell has an `id`, `area`, `bounds`, a `point` inside it, a `centroid`, `path()`, `neighbours()`, `vertices()`, `contains(x, y)`, `polygons(flatness?)` and `inscribedCircle()`. `merge(cells)` joins cells into one shape with all of these, apart from `id`, `neighbours()` and `vertices()`.

Each vertex has `x`, `y`, `cells()` and `neighbours()`. Each edge has its `ends`, `length`, `midpoint`, `cells()`, the `grid` it came from, `path()` and `line(flatness?)`.

`options` needs a `width` and `height`, and takes a `margin`, `tolerance`, `maxPrimitives`, `maxVertices` and custom grid `types`.

The [docs](https://liamegan.github.io/Pencilcase/svgriddle/) explain all of this with live examples.

## Development

SVGriddle lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
```

The docs are in [`docs/svgriddle`](../../docs/svgriddle). Run them with `pnpm docs:dev` at the root.

See the [root README](../../README.md#releases) for how to release it.

## Licence

MIT
