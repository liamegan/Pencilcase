# Penup

Get lines ready for a pen plotter. Penup cuts them to the page, removes ink drawn twice, joins lines that meet, and orders them so the pen travels less. Then it writes an SVG with a layer for each pen, and tells you roughly how long it will take.

It runs in Node and browsers, doesn't touch the DOM, and has no dependencies.

```js
import { plan } from "@liamegan1/penup"

const plot = plan(
  [
    { name: "grid", stroke: "#1b1b1b", strokeWidth: 0.3, lines: grid.strokeLines() },
    { name: "rings", stroke: "#c8432b", strokeWidth: 0.5, lines: drawing.lines },
  ],
  { width: 210, height: 297, margin: 10 }
)

plot.toSVG({ title: "Rings, seed 42" }) // a whole SVG file
plot.stats().seconds // a rough plotting time
plot.layers[1].lines // the tidied lines
```

Penup is for plotting. To show lines on screen exactly as they are, use [Easel](../easel), which takes the same layers. [Screen or paper](https://liamegan.github.io/Pencilcase/screen-or-paper) compares them.

## Install

```sh
npm install @liamegan1/penup
```

It ships as ES modules with TypeScript types.

## Lines

A line is a list of `[x, y]` points, or any object with `points` and maybe `closed`. [Contourist](../contourist)'s lines and [SVGriddle](../svgriddle)'s `strokeLines()` work as they are.

You always get back plain `{ points, closed }`. Curves have to be made of short straight lines, and anything else on a line, such as its colour, is dropped. Put lines for different pens in different layers.

## What it does to them

Each layer is one pen. Layers are never mixed or moved, and what you pass in isn't changed. These steps run in this order:

| Option | Default | What it does |
| --- | --- | --- |
| `margin` | `0` | Cuts off anything outside the page, less this margin. |
| `simplify` | `0.02` | Drops points this close to the line without them. |
| `dedupe` | `{ tolerance: 0.05, minOverlap: 1 }` | Removes ink drawn twice. |
| `join` | `0.05` | Joins lines whose ends are this close. |
| `order` | `{ rotateClosed: true }` | Draws the nearest line next. |

Set any of them to `false` to leave it out. The defaults suit millimetres, so change them if you work in another `unit`.

**If you double lines on purpose** to make them darker, set `dedupe: false`. Otherwise the second pass is removed.

`home` is where the pen starts and finishes each layer, `[0, 0]` by default.

## Time

```js
plot.stats({ drawSpeed: 40, travelSpeed: 120, liftTime: 0.25 })
```

This returns `lines`, `points`, `penDown`, `penUp` and `seconds`, in total and for each of its `layers`. The time ignores speeding up and slowing down, so many short lines take longer than it says. Time one real plot to find the right speeds for your plotter.

## API

| Export | What it does |
| --- | --- |
| `plan(layers, options)` | Runs every step, and returns `layers`, `toSVG(options?)` and `stats(options?)`. |
| `simplify(lines, tolerance?)` | Drops points that make no visible difference. |
| `dedupe(lines, options?)` | Removes ink drawn twice. |
| `join(lines, tolerance?)` | Joins lines whose ends meet. |
| `order(lines, options?)` | Orders lines to shorten the travel between them. |

[examples/node.js](examples/node.js) plots a grid and contour rings with two pens. Run it with `pnpm example`.

The [docs](https://liamegan.github.io/Pencilcase/penup/) explain all of this with live examples.

## Development

Penup lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
```

See the [root README](../../README.md#releases) for how to release it.

## Licence

MIT
