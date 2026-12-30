# Turtleman

Draw with turtle graphics, like Logo. Steer a turtle round the page, and get its lines as plain points or SVG.

It runs in browsers and Node, and has no dependencies.

```js
import { Turtleman } from "turtleman"

const turtle = new Turtleman({ width: 600, height: 400, strokeColour: "blue" })
document.body.append(turtle.element)

for (let i = 0; i < 5; i++) {
  turtle.forward(150)
  turtle.right((Math.PI * 4) / 5)
}
```

Coming from version 1? Angles are now in radians and points are `[x, y]`. See [Upgrading to 2.0](https://liamegan.github.io/Pencilcase/turtleman/guides/upgrading).

## Install

```sh
npm install turtleman
```

It ships as ES modules with TypeScript types.

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `width`, `height` | `500` | The page's size. |
| `startPosition` | the middle | Where the turtle starts, as `[x, y]`. |
| `heading` | `0` | Which way it faces. 0 is right, and larger angles turn clockwise. |
| `angleType` | `"radians"` | Or `"degrees"`. |
| `penDown` | `true` | Whether it draws as it moves. |
| `strokeColour` | `"black"` | The pen's colour. |
| `strokeWidth` | `2` | The pen's width. |
| `lineCap` | `"round"` | How lines end: `"round"`, `"butt"` or `"square"`. |
| `crop` | `true` | Cuts lines off at the edge of the page. |
| `offset` | `[0, 0]` | Moves what's drawn, without moving the turtle. |
| `precision` | `2` | Decimal places to keep in the SVG. |
| `mode` | `"contiguous"` | Or `"discrete"`, for a separate element for each segment. |
| `filename` | `"turtleman_drawing"` | The name for downloads. |

## Steering

- **Move:** `forward` (`fd`, `fw`), `backward` (`bk`), `goto` (`setxy`), `moveby` (`mb`), `home` (`hm`), and `jumpto` (`jump`), which doesn't draw.
- **Turn:** `right` (`rt`), `left` (`lt`) and `setheading` (`seth`).
- **Pen:** `penup` (`pu`), `pendown` (`pd`), and the `strokeColour` and `strokeWidth` properties.
- **Start again:** `reset(options)`, or `clearDrawing()` to leave the turtle where it is.

`drawCommands("forward 100\nright 1.57")` does the same from text.

## Getting the drawing

- **`turtle.element`** is an element to put in a page. It updates by itself, and has a download link.
- **`turtle.toSVG()`** is the whole file as a string.
- **`turtle.lines`** is every line, as `{ points, closed, strokeColour, strokeWidth }`.
- **`turtle.layers`** is the same lines sorted by pen, ready for [Easel](../easel) or [Penup](../penup).

[examples/node.js](examples/node.js) draws a Hilbert curve. Run it with `pnpm example`.

The [docs](https://liamegan.github.io/Pencilcase/turtleman/) explain all of this with live examples.

## Development

Turtleman lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
```

See the [root README](../../README.md#releases) for how to release it.

## Licence

MIT
