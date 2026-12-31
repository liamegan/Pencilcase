---
name: pencilcase
description: Pencilcase, Liam Egan's drawing libraries for SVG and pen plotters - svgriddle, contourist, turtleman, and @liamegan1/cutout, easel, flowlines, lettering, penup and scatter. Use when writing or debugging code that imports any of them, or when making plotter art or generative line drawings in JavaScript - grids and cells, contour rings, hatching, clipping, flow fields, packing, single-line text, plotter-ready SVG.
---

# Pencilcase

Nine small ES-module packages that pass **plain points** to each other. Each installs alone, and runs in Node and browsers.

- **Exact options and types:** `node_modules/<package>/types/index.d.ts`. Read it when an option you need isn't here.
- **Docs, with live examples:** `https://liamegan.github.io/Pencilcase/<name>/`, such as `/cutout/`.
- **Source:** https://github.com/liamegan/Pencilcase

Written for svgriddle 2.1, contourist 0.3, turtleman 2.0, cutout 0.3, scatter 0.2, flowlines 0.2, lettering 0.2, penup 0.2 and easel 0.1. Turtleman 1 and SVGriddle 1 used degrees.

## Pick packages

| To | Use |
| --- | --- |
| Divide a page into cells; edit, snap to or select them | `svgriddle` → [references/svgriddle.md](references/svgriddle.md) |
| Fill or surround a shape with rings, waves, spirals, short hatching strokes or a skeleton; put things along a line | `contourist` → [references/contourist.md](references/contourist.md) |
| Cut lines to a shape, fill it with parallel lines, join shapes, shrink or grow one | `@liamegan1/cutout` |
| Fill a shape with lines that follow noise, or go round obstacles | `@liamegan1/flowlines` |
| Spread points, pack circles, pack your own motifs | `@liamegan1/scatter` |
| Write text as single pen strokes | `@liamegan1/lettering` |
| Draw step by step, grow or branch | `turtleman` |
| **Show** a drawing in a page, or save it as SVG | `@liamegan1/easel` |
| **Plot** a drawing with a pen | `@liamegan1/penup` |

Read the reference file before writing svgriddle or contourist code. The rest are covered below.

A drawing is nearly always: **make shapes → fill them with lines → group lines into layers → Easel or Penup.**

## Shared rules

- **Line:** `[[x, y], …]` for an open one, or `{ points, closed }`. A closed line doesn't repeat its first point. Drawn lines come back in the object form.
- **Shape:** a *list of loops*, even when there's only one: `[outline]`, or `[outline, hole]`. Overlapping loops cut holes in each other (even-odd). Passing a bare outline throws.
- **Shapes and lines convert by hand.** A shape's loops drawn as lines: `shape.map((points) => ({ points, closed: true }))`. Closed lines already work as loops.
- **A dot** is a line that ends where it starts: `[p, p]`.
- **Angles** are radians, clockwise on screen, with 0 pointing right. SVG's `rotate()` wants degrees. (Contourist's `from.facing` is the exception: 0 is up.)
- **Units** are whatever the page uses, but the defaults suit **millimetres**. For a page in pixels, set the tolerances yourself.
- **Page:** `{ width, height, margin }` works for svgriddle, Penup and Easel alike. Easel ignores `margin`.
- **Repeatable:** the same input and `seed` always give the same drawing. Get variations by changing `seed`.
- **Curves** arrive as short straight lines. Make your own with enough points to look smooth.
- **Misspelt options throw**, except in svgriddle, which ignores them. Check its names against the reference.

## Easel: show it

```js
import { draw, toSVG } from "@liamegan1/easel"

const page = { width: 210, height: 297 }
const layers = [{ name: "rings", lines, stroke: "#c8432b", strokeWidth: 0.4 }]

draw(document.querySelector("svg"), layers, page) // replaces the contents and sets viewBox; call again to redraw
toSVG(layers, { ...page, unit: "mm", background: "#fff", title: "Rings" }) // a file, as text
```

A layer has `lines` (which can also hold path data strings), `name`, `stroke`, `strokeWidth`, `fill`, and `attributes`: an object for the whole layer, or a function of each line, `({ depth }) => ({ opacity: 1 - depth })`. `pathOf(line)` gives path data for one line.

## Penup: plot it

```js
import { plan } from "@liamegan1/penup"

const plot = plan(layers, { width: 210, height: 297, margin: 10 })
plot.toSVG({ title: "Rings" }) // millimetres, with a numbered layer for each pen
plot.stats() // { lines, points, penDown, penUp, seconds, layers }
plot.layers // the tidied lines; give them to Easel to preview exactly what gets plotted
```

- **One layer is one pen.** Layers only take `name`, `stroke`, `strokeWidth` and `lines`: `fill` or `attributes` throws. Fill areas with `hatch` instead.
- It cuts to the margin, then simplifies, removes ink drawn twice, joins and orders. Turn a step off with `false`: `{ dedupe: false }` keeps lines doubled on purpose.
- Joining drops anything else on a line, so split lines into layers by colour **before** `plan`.

## Cutout: cut, fill, merge, inset

```js
import { clip, hatch, inset, merge } from "@liamegan1/cutout"

clip(lines, shape) // or { keep: "outside" }
hatch(shape, { spacing: 1.5, angle: Math.PI / 4, connect: true }) // connect: zigzag, for fewer pen lifts
merge([shapeA, shapeB]) // a list of shapes → one shape
inset(shape, 2) // smaller; -2 is larger. [] once nothing is left
```

`hatch` lines up across separate shapes by default (`anchor: "page"`). SVG clip paths don't work on a plotter, so use `clip`.

## Flowlines: follow a field

```js
import { angles, around, curl, distance, flow, noise, slope } from "@liamegan1/flowlines"

const hills = noise({ scale: 80, seed: 7 }) // a surface: (x, y) → number
const lines = flow(curl(around(hills, [rock], { reach: 20 })), { shape: [outline, rock], spacing: 2 })
```

- **Surfaces** are `(x, y) → number`: `noise`, `around(surface, obstacles)`, `distance(shape)` (negative inside), or your own.
- **Fields** are `(x, y) → [dx, dy]`: `curl(surface)` along its contours, `slope(surface)` up it, `angles(fn)` from radians, or your own.
- To go round an obstacle, use `around` *and* put the obstacle's loop in `shape`.
- `slope(distance(shape))` stands lines out from an edge, like fur. `spacing` can be a function of `(x, y)`.

## Scatter: spread and pack

```js
import { pack, packMotifs, scatter } from "@liamegan1/scatter"

scatter(shape, { spacing: 4 }) // [[x, y], …]; spacing can be a function, with Infinity to leave a place empty
pack(shape, { min: 1, max: 12, gap: 0.5 }) // [{ centre, radius, points, closed }, …], which are lines as they are
packMotifs(shape, [star, { shape: leaf, lines: veins }], { min: 0.5, max: 2, gap: 0.5 })
// [{ motif, position, scale, rotation, lines }, …]; min and max are scales; draw with .flatMap((p) => p.lines)
```

`packMotifs` is the slow one: raise `min` first. For nearly round motifs, use `pack` and draw one in each circle. Scattered points can sit right on the edge, so shrink the shape with Cutout's `inset` to leave a margin.

## Lettering: single-stroke text

```js
import { write } from "@liamegan1/lettering"

const title = write("Rings & Rivers", { size: 12, x: 105, y: 280, align: "center" }) // y is the baseline
title.lines // also title.width, title.letters
```

`size` is required, and capitals are about two thirds of it. `maxWidth` wraps. Characters the font lacks throw unless `missing: "skip"`. `readFont(svgText)` loads EMS and Hershey SVG fonts, for `font`.

## Turtleman: steer a turtle

```js
import { Turtleman } from "turtleman"

const turtle = new Turtleman({ width: 200, height: 200, strokeWidth: 0.4 }) // starts in the middle, facing right
turtle.forward(50)
turtle.right(Math.PI / 2)
turtle.jumpto(20, 20) // moves without drawing
turtle.layers // sorted by pen, ready for Easel or Penup; or turtle.lines, turtle.toSVG(), turtle.element (browser)
```

`angleType: "degrees"` suits Logo code. `drawCommands("fd 100\nrt 90")` runs text.

## Recipes

**A cell-by-cell grid, plotted with two pens**

```js
import { hatch, inset } from "@liamegan1/cutout"
import { plan } from "@liamegan1/penup"
import { combine, polar, square } from "svgriddle"

const page = { width: 210, height: 297, margin: 15 }
const grid = combine([square({ cellWidth: 30, cellHeight: 30 }), polar({ spokes: 12, spacing: 25 })], page)
const fill = grid.cells
  .filter(({ id }) => id % 2)
  .flatMap((cell) => hatch(inset(cell.polygons(), 0.8), { spacing: 1.2, angle: cell.id }))

const svg = plan(
  [
    { name: "grid", stroke: "#1b1b1b", lines: grid.strokeLines() },
    { name: "fill", stroke: "#c8432b", lines: fill },
  ],
  page
).toSVG()
```

**Text along contour rings**

```js
import { fromPolygons, trace } from "contourist"
import { write } from "@liamegan1/lettering"

const { lines } = trace(fromPolygons(shape), { width: 210, height: 297, spacing: 8 })
const { letters } = write("round and round ", { size: 6 })
const widths = letters.map(({ width }) => width)
const text = lines.flatMap((ring) =>
  ring
    .reversed() // so it reads from the outside
    .place(widths, { repeat: true, maxTurn: 0.9 })
    .flatMap((spot) => letters[spot.index].at(spot))
)
```

**Without a build step**

Load `https://cdn.jsdelivr.net/npm/<package>@<major>/dist/index.js`, with `@0` for those below 1.0. svgriddle also needs `wtc-math` in an import map: `https://cdn.jsdelivr.net/npm/wtc-math@1/dist/index.es.js`. The others have no dependencies.

## In a browser, stay responsive

- Redraw by calling `draw` again: it's one element per line, so join lines that look alike into one path when there are thousands.
- Convert the pointer with `new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())`.
- Make shapes, grids and tracers once, outside the redraw. Contourist's `createTracer()` keeps the slow parts between redraws.
