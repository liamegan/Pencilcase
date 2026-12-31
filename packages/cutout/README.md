# Cutout

Cut lines to any shape, fill it with hatching, or merge and inset shapes. A pen plotter ignores clip paths and draws everything, so Cutout cuts the lines themselves.

It runs in Node and browsers, doesn't touch the DOM, and has no dependencies.

```js
import { clip, hatch, inset, merge } from "@liamegan1/cutout"

const shape = [
  [[20, 20], [190, 20], [190, 270], [20, 270]], // the outline
  [[60, 60], [150, 60], [150, 120], [60, 120]], // a hole
]

hatch(shape, { spacing: 2, angle: Math.PI / 4 }) // parallel lines across it
clip(lines, shape) // the parts of your lines inside it
clip(lines, shape, { keep: "outside" }) // the parts outside it
inset(shape, 2) // the shape, 2 smaller all the way round
merge([shape, another]) // both as one shape
```

## Install

```sh
npm install @liamegan1/cutout
```

It ships as ES modules with TypeScript types.

## Lines and shapes

A **line** is a list of `[x, y]` points, or any object with `points` and maybe `closed`. You always get back plain `{ points, closed }`, ready for [Penup](../penup).

A **shape** is a list of loops. Each is a list of points or a closed line. Where loops overlap they cut holes in each other. A [SVGriddle](../svgriddle) cell's `polygons()` works as it is, and so do [Contourist](../contourist)'s closed rings.

Curves have to be made of short straight lines, and what you pass in isn't changed.

## `clip(lines, shape, options?)`

| Option | Default | What it does |
| --- | --- | --- |
| `keep` | `"inside"` | Set it to `"outside"` to keep the rest instead. |
| `minLength` | `0.2` | Drops cut pieces shorter than this. Lines that weren't cut always stay. |

Lines that run along the shape's edge count as inside.

## `hatch(shape, options)`

| Option | Default | What it does |
| --- | --- | --- |
| `spacing` | | The distance between lines. You have to give this one. |
| `angle` | `0` | In radians, clockwise from level. |
| `anchor` | `"page"` | Lines up separate shapes. `"shape"` centres the lines in each one, and a point pins them there. |
| `offset` | `0.5` | How far the lines sit from the anchor, as a share of the spacing. |
| `connect` | `false` | Joins neighbouring lines into a zigzag, for fewer pen lifts. |
| `minLength` | `0.2` | Drops lines shorter than this. |

## `merge(shapes)`

Joins a list of shapes into one, without the lines between them. Shapes that don't touch stay as separate outlines.

## `inset(shape, distance)`

Shrinks a shape by the same distance all the way round, or grows it when the distance is below 0. A shape can split, or vanish and give you an empty list.

Both return a shape: a list of loops that never cross. Outlines run clockwise on screen, and holes the other way.

[examples/node.js](examples/node.js) fills a grid with hatching and contours. Run it with `pnpm example`.

The [docs](https://liamegan.github.io/Pencilcase/cutout/) explain all of this with live examples.

## Development

Cutout lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
```

See the [root README](../../README.md#releases) for how to release it.

## Licence

MIT
