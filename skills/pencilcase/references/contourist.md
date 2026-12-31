# contourist

Turns a shape into lines, each of which is a surface to put things along.

```js
import { createTracer, fromImageData, fromPolygons, pens, trace } from "contourist"

const drawing = trace(fromPolygons([outline, hole]), { width: 210, height: 297, spacing: 5 })
drawing.lines // Line objects, which every other package takes as they are
```

`fromPolygons` takes a list of loops, or a cell's `polygons()`. `fromImageData` traces canvas pixels, stretched to fill the page, so match its proportions.

## `trace` options

| To | Set |
| --- | --- |
| Choose the lines | `draw`: `"rings"` (default), `"spiral"`, `"hatching"`, `"skeleton"`, `"outline"`, or a list of them |
| Space them | `spacing`, `growth` (multiplies it each step), `maxSteps` |
| Send waves from some sides | `from: { facing, spread }`. **`facing` is clockwise from up.** Add `stopAtWalls: false` to carry on across the page, outside the shape |
| Go round something | `obstacle: shape` |
| Loosen them | `smooth`, `noise: { strength, size }`, `wobble: { start, end }`, `twist` |
| Break them up | `gaps: { start, end, pen }`, with `pens` or your own rule; `length: { start, end }` |
| Control hatching | `hatch: { spacing, length, angle, jitter }` |
| Trade speed for detail | `resolution` (512 by default) |

Settings with a `start` and `end` change from the first step to the last.

Contourist samples the shape on a grid, so its edges are very close, not exact. For exact parallel lines or an exact smaller outline, use Cutout's `hatch` and `inset`.

## Lines

Each has `points`, `closed`, `kind`, `side`, `step`, `distance`, `depth` (0 at the outline to 1 at the last step) and `gap`.

| Method | Gives you |
| --- | --- |
| `at(along)`, `every(spacing)` | `{ x, y, along, tangent, normal, angle, curvature }` |
| `point(along, across)`, `nearest(x, y)` | From the line to the page, and back |
| `place(widths, { repeat, align, gap, across, maxTurn })` | Spots for letters or shapes, each with an `index` and an SVG `transform` |
| `warp(artwork, { along, across, scale, closed })` | Flat artwork, bent to follow the line |
| `slice(from, to)`, `offset(across)`, `reversed()` | More lines |
| `path()` | SVG path data |

`new Line(points, { closed: true })` gives these methods to any points, from any package.

## Redraw quickly

```js
const tracer = createTracer() // one for each drawing
const shape = fromPolygons([outline]) // made once: a new shape is always measured again
const redraw = (spacing) => tracer.trace(shape, { width: 210, height: 297, spacing })
```

While something is dragged, drop `resolution` to 256.
