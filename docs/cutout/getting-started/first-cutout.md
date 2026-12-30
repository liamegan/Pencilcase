# Your first cutout

Make a shape, fill it, and cut some lines to fit round it. {.lead}

## Make a shape

A shape is a list of loops, and a loop is a list of points. This one is a single loop:

```js
const star = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2
  const radius = i % 2 ? 30 : 65
  return [105 + radius * Math.sin(angle), 148 - radius * Math.cos(angle)]
})
const shape = [star]
```

Lengths can be in any unit. These suit an A4 page in millimetres.

## Fill it

[`hatch`](/cutout/api/functions/hatch) draws parallel lines across it. Angles are in radians:

```js
import { clip, hatch } from "@liamegan1/cutout"

const inside = hatch(shape, { spacing: 2, angle: Math.PI / 4 })
```

## Cut lines round it

[`clip`](/cutout/api/functions/clip) keeps only the parts of your lines that you want. These are level lines down the whole page, with the star left out:

```js
const level = Array.from({ length: 60 }, (_, i) => [[10, 5 * i], [200, 5 * i]])
const outside = clip(level, shape, { keep: "outside" })
```

## Plot it

Both give you plain lines, which [Penup](/penup/) turns into a file:

```js
import { writeFileSync } from "node:fs"
import { plan } from "@liamegan1/penup"

const plot = plan(
  [
    { name: "star", stroke: "#c8432b", lines: inside },
    { name: "background", lines: outside },
  ],
  { width: 210, height: 297, margin: 10 }
)
writeFileSync("star.svg", plot.toSVG())
```

## Next

- [Shapes](/cutout/guides/shapes) covers holes, and shapes from the other packages.
- [Clipping](/cutout/guides/clipping) covers edges and short pieces.
- [Hatching](/cutout/guides/hatching) covers lining up, cross-hatching and zigzags.
