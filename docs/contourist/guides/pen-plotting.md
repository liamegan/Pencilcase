# Pen plotting

Every line is one stroke of the pen, in the units of your page. {.lead}

## Set the size

Use millimetres for the page, and give `toSVG` the unit:

```js
import { writeFileSync } from "node:fs"

const drawing = trace(shape, { width: 210, height: 297, spacing: 2 })
writeFileSync("drawing.svg", drawing.toSVG({ unit: "mm", strokeWidth: 0.3 }))
```

## Lift the pen less

- A **spiral** draws a whole shape in one stroke, or one for each part of a shape that splits.
- **Gaps** are real cuts, not dashes, so every plotter follows them. Each is another lift, and small ones add up fast.
- Set `gaps.minStroke` to skip parts too short to be worth it.

Lines aren't sorted to shorten the travel between them. Run the file through a tool such as [vpype](https://vpype.readthedocs.io), with its `linesort` command, if that matters for your plotter.

## Several pens

`toSVG` puts each kind of line in a group, such as `rings`, `hatching` or `outside-rings`. To split lines another way, make a file for each:

```js
const near = drawing.lines.filter((line) => line.depth < 0.5)
const paths = near.map((line) => `<path d="${line.path()}"/>`)
```

## Stay on the page

Rings stay inside their shape, and waves stop just short of the page's edge. `twist` and a strong `wobble` can carry lines past it, so check before you plot.
