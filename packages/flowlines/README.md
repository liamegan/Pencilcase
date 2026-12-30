# Flowlines

Fill a shape with evenly spaced lines that follow noise, or any field of directions, and bend round obstacles. For pen plots and generative drawings.

It gives you plain points, runs in Node and browsers, and has no dependencies.

```js
import { around, curl, flow, noise } from "@liamegan1/flowlines"

const hills = noise({ seed: 7, scale: 80 })
const field = curl(around(hills, rocks, { reach: 20 }))

const lines = flow(field, { shape: [outline, ...rocks], spacing: 2 })
// [{ points: [[x, y], …], closed: false }, …]
```

Draw the lines with [Easel](../easel), or plot them with [Penup](../penup).

## Install

```sh
npm install @liamegan1/flowlines
```

It ships as ES modules with TypeScript types.

## `flow(field, options)`

Fills a shape with lines that follow a field.

| Option | Default | What it does |
| --- | --- | --- |
| `shape` | | The area to fill, as a list of loops. |
| `spacing` | | The distance between lines, or a function of `(x, y)` that gives it. |
| `closest` | `0.5` | How near a line may get to another before it stops, as a share of the spacing. |
| `minLength` | the spacing | Drops lines shorter than this. |
| `maxLength` | none | The longest a line may be. The flow carries on after a gap, as dashes. |
| `seeds` | the middle | Points to start the first lines from. |
| `stopAt` | none | A function of `(x, y)`. Lines end wherever it returns true. |

You have to give `shape` and `spacing`. A shape is a list of loops, such as an SVGriddle cell's `polygons()`. Where loops overlap they cut holes in each other.

## Fields

A field is any function that takes `(x, y)` and returns a direction, as `[dx, dy]`. These make one:

- **`angles(angle)`** takes a number in radians, or a function of `(x, y)` that returns one. 0 points right, and larger angles turn clockwise on screen.
- **`curl(surface, { step })`** follows the contours of a surface, which is any function of `(x, y)` that returns a number.
- **`slope(surface, { step })`** runs straight uphill, at right angles to `curl`.

These make surfaces:

- **`noise({ scale, seed, octaves })`** gives smooth hills, from about -1 to 1.
- **`around(surface, obstacles, { reach })`** bends a surface, so that its `curl` flows round obstacles.
- **`distance(shape)`** is how far each point is from a shape's edge, and negative inside. Its `slope` stands straight out from the edge, like fur.

Everything is worked out the same way each time, so the same input always gives the same lines.

[examples/node.js](examples/node.js) fills a grid with water flowing round rocks. Run it with `pnpm example`.

The [docs](https://liamegan.github.io/Pencilcase/flowlines/) explain all of this with live examples.

## Development

Flowlines lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
```

See the [root README](../../README.md#releases) for how to release it.

## Licence

MIT
