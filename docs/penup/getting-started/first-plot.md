# Your first plot

Give Penup some lines and a page, and get an SVG that's ready to plot. {.lead}

## Bring some lines

A line is a list of `[x, y]` points. Here are 40 circles that step across an A5 page:

```js
const circles = Array.from({ length: 40 }, (_, i) => ({
  closed: true,
  points: Array.from({ length: 90 }, (_, j) => {
    const angle = (j / 90) * Math.PI * 2
    return [20 + i * 2.8 + 30 * Math.cos(angle), 105 + 30 * Math.sin(angle)]
  }),
}))
```

`closed` means the line returns to its first point. Leave it out, or pass the list of points on its own, for a line with two ends.

## Plan the plot

[`plan`](/penup/api/functions/plan) takes a list of layers, one for each pen, and the page:

```js
import { plan } from "@liamegan1/penup"

const plot = plan([{ name: "circles", lines: circles }], {
  width: 148,
  height: 210,
  margin: 10,
})
```

Circles that cross the margin are cut there. The rest are tidied, and put in order.

## Write the file

```js
import { writeFileSync } from "node:fs"

writeFileSync("circles.svg", plot.toSVG({ title: "Circles" }))
```

The page is in millimetres unless you set another `unit`, so the file opens at the right size.

## See how long it will take

```js
const { lines, seconds } = plot.stats()
console.log(`${lines} lines, about ${Math.round(seconds / 60)} minutes`)
```

## From the other packages

Contourist's lines work as they are. From SVGriddle, use `strokeLines()`, as `strokes()` gives path strings rather than points:

```js
const plot = plan(
  [
    { name: "grid", lines: grid.strokeLines() },
    { name: "rings", lines: drawing.lines },
  ],
  { width: 210, height: 297 }
)
```

## Next

- [Layers and pens](/penup/guides/layers) covers colours and changing pens.
- [Tidying lines](/penup/guides/tidying) explains each step, and when to turn one off.
- [Estimating time](/penup/guides/time) covers setting the speeds for your plotter.
