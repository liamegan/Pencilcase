# Fonts

Lettering comes with one font, and can read others. {.lead}

## Relief SingleLine

[Relief SingleLine](https://github.com/isdat-type/Relief-SingleLine) is a clean sans, drawn for engraving and plotting by students at the isdaT design school in Toulouse. It has over 400 characters.

## Read another

[`readFont`](/lettering/api/functions/readFont) takes the text of an SVG font:

```js
import { readFileSync } from "node:fs"
import { readFont, write } from "@liamegan1/lettering"

const font = readFont(readFileSync("EMSTech.svg", "utf8"))
write("Hello", { size: 12, font })
```

In a page, fetch the file and read its text.

## Where to find them

Inkscape's Hershey Text comes with 18, including scripts, serifs and handwriting. On Linux they're usually in `/usr/share/inkscape/extensions/svg_fonts`. The [full collection](https://gitlab.com/oskay/svg-fonts) has more.

Check a font's licence before you share its file. It's usually at the top of the file.

## Which files work

A single-line font holds letters as strokes. Ordinary TTF and OTF fonts hold outlines, so they won't work, and an SVG font made from one would plot as outlines.
