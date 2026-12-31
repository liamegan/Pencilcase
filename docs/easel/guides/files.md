# Files

`toSVG` gives you the whole file as a string, in Node or a browser. {.lead}

```js
import { writeFileSync } from "node:fs"
import { toSVG } from "@liamegan1/easel"

const page = { width: 210, height: 297, unit: "mm" }
writeFileSync("drawing.svg", toSVG(layers, { ...page, title: "Cells and rings" }))
```

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `width`, `height` | | The page's size. You have to give these. |
| `unit` | none | The unit for a file's size, such as `"mm"`. Only `toSVG` uses it. |
| `background` | none | A colour for the page. |
| `decimals` | `3` | Decimal places to keep. |
| `title` | none | What the drawing is, for screen readers and tooltips. |
| `description` | none | More about it, or notes to keep with it. |

You can add a `margin` too, and it's ignored. That lets you use one page for SVGriddle, Penup and Easel.

## Size

Without a `unit`, the file has no size of its own, and fills whatever space it's put in. With one, it opens at its real size in drawing software.

## Layers in the file

Each layer is a group, with its name as its `id`. Inkscape, Illustrator and Figma show those names.

Colours have to stand on their own in a file, as there's no page to give a CSS variable its value.

## For a plotter

Use [Penup](/penup/) with the same layers. Its files have a numbered layer for each pen, and it saves time by tidying the lines first.

```js
import { plan } from "@liamegan1/penup"

writeFileSync("plot.svg", plan(layers, page).toSVG())
```

Penup needs points, so use SVGriddle's `strokeLines()` in place of `strokes()`. It doesn't take `fill` or `attributes`, as a pen can't draw them. [Screen or paper](/screen-or-paper) compares the two.

## Let people download it

```js
const url = URL.createObjectURL(new Blob([toSVG(layers, page)], { type: "image/svg+xml" }))
Object.assign(document.createElement("a"), { href: url, download: "drawing.svg" }).click()
URL.revokeObjectURL(url)
```
