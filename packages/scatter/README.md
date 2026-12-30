# Scatter

Fill a shape with evenly spread points, or with packed circles that never overlap. For stippling, textures and placing motifs.

It gives you plain points, runs in Node and browsers, and has no dependencies.

```js
import { pack, scatter } from "@liamegan1/scatter"

const points = scatter([outline], { spacing: 4 })
// [[x, y], …]

const circles = pack([outline], { min: 1, max: 12, gap: 0.5 })
// [{ centre: [x, y], radius, points: [[x, y], …], closed: true }, …]
```

Draw them with [Easel](../easel), or plot them with [Penup](../penup).

## Install

```sh
npm install @liamegan1/scatter
```

It ships as ES modules with TypeScript types.

## `scatter(shape, options)`

Spreads points evenly, but not in a pattern.

| Option | Default | What it does |
| --- | --- | --- |
| `spacing` | | The least distance between points, or a function of `(x, y)` that gives it. |
| `seed` | `1` | A whole number. Each one gives a different result. |

Where a `spacing` function returns `Infinity`, or anything that isn't above 0, the shape is left empty.

## `pack(shape, options)`

Fits circles together, starting with the largest.

| Option | Default | What it does |
| --- | --- | --- |
| `min` | | The smallest radius. |
| `max` | | The largest radius. |
| `gap` | `0` | The least space between circles, and at the shape's edge. |
| `seed` | `1` | A whole number. Each one gives a different result. |

A shape is a list of loops, such as an SVGriddle cell's `polygons()`. Where loops overlap they cut holes in each other. The same input always gives the same result.

[examples/node.js](examples/node.js) fills the cells of a grid with circles and dots. Run it with `pnpm example`.

The [docs](https://liamegan.github.io/Pencilcase/scatter/) explain all of this with live examples.

## Development

Scatter lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
```

See the [root README](../../README.md#releases) for how to release it.

## Licence

MIT
