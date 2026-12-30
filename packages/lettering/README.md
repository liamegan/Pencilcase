# Lettering

Write text as single pen strokes. Ordinary fonts are outlines, so a plotter draws round every letter. Lettering draws along it instead.

It runs in Node and browsers, doesn't touch the DOM, and has no dependencies. It comes with a font, [Relief SingleLine](https://github.com/isdat-type/Relief-SingleLine).

```js
import { write } from "@liamegan1/lettering"

const title = write("Rings & Rivers", { size: 12, x: 105, y: 280, align: "center" })

title.lines // every stroke, as { points, closed }
title.width // how wide it is
```

The lines are plain points, ready for [Penup](../penup).

## Install

```sh
npm install @liamegan1/lettering
```

It ships as ES modules with TypeScript types.

## `write(text, options)`

| Option | Default | What it does |
| --- | --- | --- |
| `size` | | The font size. Capitals are about two thirds of it. You have to give this one. |
| `x`, `y` | `0` | Where the first line of text sits. `y` is its baseline. |
| `align` | `"start"` | Which part of each line of text goes at `x`: `"start"`, `"center"` or `"end"`. |
| `lineHeight` | `1.4` | The distance between lines of text, as a multiple of the size. |
| `letterSpacing` | `0` | Extra space between letters. |
| `maxWidth` | | Wraps the text between words. |
| `flatness` | `0.05` | How far the short straight lines in a curve may stray from it. |
| `font` | Relief | A font from `readFont`. |
| `missing` | `"throw"` | `"skip"` leaves a gap for characters the font doesn't have. |

A line break starts a new line of text. Relief covers most languages written in the Latin alphabet.

You get back `lines`, `width`, and `letters`: one for each character, with its `char`, `width` and `lines`.

## Put letters anywhere

`letter.at({ x, y, angle })` draws a letter by the middle of its base, with the angle in radians. It takes what [Contourist](../contourist)'s `place()` gives you, to set text along a line:

```js
const { letters } = write("round and round ", { size: 5 })
const widths = letters.map((letter) => letter.width)

const lines = ring
  .place(widths, { repeat: true })
  .flatMap((spot) => letters[spot.index].at(spot))
```

## `readFont(svg)`

Reads an SVG font, such as the EMS and Hershey fonts that come with Inkscape:

```js
const font = readFont(readFileSync("EMSTech.svg", "utf8"))
write("Hello", { size: 12, font })
```

[examples/node.js](examples/node.js) sets a sentence along contour rings. Run it with `pnpm example`.

The [docs](https://liamegan.github.io/Pencilcase/lettering/) explain all of this with live examples.

## Development

Lettering lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo. Run `pnpm install` at its root, then in this folder:

```sh
pnpm check          # type-check, then test in Node
pnpm test:browser   # the same tests in your browser
pnpm font           # rebuild src/relief.js from the font in font/
```

See the [root README](../../README.md#releases) for how to release it.

## Licence

The code is MIT.

The font, in `src/relief.js` and `font/`, is copyright 2022 The Relief SingleLine Project Authors, under the [SIL Open Font License 1.1](OFL.txt). It was converted from the project's SVG font. You can sell or share anything you draw with it.
