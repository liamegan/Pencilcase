# Your first drawing

Make a shape, trace it, and put the lines on a page. {.lead}

## Trace a shape

[`trace`](/contourist/api/functions/trace) takes a shape and the size of the page:

```js
import { fromPolygons, trace } from "contourist"

const star = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2
  const radius = i % 2 ? 40 : 90
  return [105 + radius * Math.sin(angle), 148 - radius * Math.cos(angle)]
})

const drawing = trace(fromPolygons([star]), { width: 210, height: 297, spacing: 4 })
```

Lengths can be in any unit. These suit an A4 page in millimetres. Lengths you leave out follow the page's size and the spacing.

## Show it

`toSVG()` gives a whole SVG file:

```js
document.body.innerHTML = drawing.toSVG({ stroke: "#14303f", strokeWidth: 0.4 })
```

To style each line, pass functions. `depth` runs from 0 at the outline to 1 at the last step:

```js
drawing.toSVG({
  stroke: (line) => `hsl(${200 + line.depth * 140} 60% 45%)`,
  strokeWidth: (line) => 0.8 - line.depth * 0.6,
})
```

Or skip it and use the lines themselves. Each has its `points`, and `path()` for SVG path data.

## Write a file from Node

```js
import { writeFileSync } from "node:fs"

writeFileSync("star.svg", drawing.toSVG({ unit: "mm" }))
```

## Next

- [Shapes](/contourist/lines/shapes) covers text, pictures and holes.
- [Kinds of line](/contourist/lines/kinds) covers spirals, hatching and skeletons.
- [Positions and normals](/contourist/drawing/positions) is the start of drawing along lines.
