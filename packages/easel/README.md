# Easel

Draw lines as SVG, straight into a page or as a file. It takes lines from any [Pencilcase](https://github.com/liamegan/Pencilcase) package, or your own points and path data.

It runs in Node and browsers, and has no dependencies.

```js
import { draw, toSVG } from "@liamegan1/easel"

const page = { width: 210, height: 297 }
const layers = [
  { name: "cells", lines: grid.strokeLines(), stroke: "#999" },
  { name: "title", lines: title.lines, strokeWidth: 0.5 },
]

draw(document.querySelector("svg"), layers, page) // in a page
const file = toSVG(layers, { ...page, unit: "mm" }) // as text
```

Easel shows exactly what you give it. To plot a drawing, pass its layers to [Penup](../penup), which cuts, tidies and orders the lines first. Penup needs points rather than path data, and has no fills. [Screen or paper](https://liamegan.github.io/Pencilcase/screen-or-paper) compares them.

## Install

```sh
npm install @liamegan1/easel
```

It ships as ES modules with TypeScript types.

## Layers

| Option | Default | What it does |
| --- | --- | --- |
| `lines` | | What to draw: a list of lines, or a string of path data. |
| `name` | | What the layer is, to find it by later. |
| `stroke` | `"#000"` | The lines' colour, or `"none"`. |
| `strokeWidth` | page's longer side ÷ 1000 | The lines' width. |
| `fill` | `"none"` | A colour to fill lines with. |
| `attributes` | | More SVG attributes, for the whole layer or for each line. |

A **line** is a list of `[x, y]` points, any object with `points` and maybe `closed`, or a string of path data.

`attributes` can be a function, which is called with each line as you gave it:

```js
{ lines: rings.lines, attributes: ({ depth }) => ({ opacity: 1 - depth }) }
```

## `draw(svg, layers, options)`

Replaces what's in the SVG, and sets its `viewBox` to the page. Call it again to redraw. Each layer is a group, with its name in `data-name`.

## `toSVG(layers, options)`

Gives you a whole file as a string. Each layer is a group, with its name as its `id`.

Both take the same options:

| Option | Default | What it does |
| --- | --- | --- |
| `width`, `height` | | The page's size. You have to give these. |
| `unit` | none | The unit for a file's size, such as `"mm"`. Only `toSVG` uses it. |
| `background` | none | A colour for the page. |
| `decimals` | `3` | Decimal places to keep. |
| `title` | none | What the drawing is, for screen readers and tooltips. |
| `description` | none | More about it, or notes to keep with it. |

## `pathOf(line, decimals?)`

The path data for one line, for when you're drawing it yourself.

[examples/node.js](examples/node.js) draws lines from four packages. Run it with `pnpm example`.

The [docs](https://liamegan.github.io/Pencilcase/easel/) explain all of this with live examples.

## Development

Easel lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
```

See the [root README](../../README.md#releases) for how to release it.

## Licence

MIT
