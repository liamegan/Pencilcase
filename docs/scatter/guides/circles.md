# Circles

`pack` fits circles into a shape so that none overlap or cross its edge. {.lead}

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `min` | | The smallest radius. |
| `max` | | The largest radius. |
| `gap` | `0` | The least space between circles, and at the shape's edge. |
| `seed` | `1` | A whole number. Each one gives a different result. |

The largest circles go in first, then smaller ones fill the room between them. A lower `min` fills more of the shape. When `min` and `max` are the same, every circle is that size.

Lines have width, so use a `gap` of at least your pen's width to stop neighbours from touching.

## Fill them

Use each circle's `centre` and `radius` to draw something in it:

<Example src="scatter/targets" label="Packed circles, each filled with rings" />

<<< @/scatter/examples/targets.js

A circle is also a loop, so it can be a shape for the other packages. Put it in a list, as in [Cutout's `hatch`](/cutout/guides/hatching):

```js
import { hatch } from "@liamegan1/cutout"

const lines = circles.flatMap((circle) => hatch([circle], { spacing: 1, angle: circle.radius }))
```

## Leave room around something

Loops that overlap cut holes in each other, so add an obstacle's outline to the shape:

```js
pack([page, obstacle], { min: 1, max: 12 })
```

## Speed

A smaller `min` takes longer, as there are more gaps to look in. If a slider feels slow, use a larger `min` while it moves.
