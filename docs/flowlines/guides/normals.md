# Normals

Draw lines that stand straight out from a shape's edge, like fur. {.lead}

<Example src="flowlines/fur" label="A blob covered in fur, with sliders for its length and the wind" />

<<< @/flowlines/examples/fur.js

A normal is the direction at right angles to an edge. Two functions work together to give you them:

```js
import { distance, flow, slope } from "@liamegan1/flowlines"

const edge = distance([blob]) // how far each point is from the shape's edge
const field = slope(edge) // straight away from it
```

## Distance

[`distance`](/flowlines/api/functions/distance) makes a surface from a shape. It's 0 on the edge, larger further out, and negative inside.

It's useful on its own too. The fur above stops where `edge(x, y)` passes a length, by making the spacing `Infinity` beyond it.

The shape can have holes and separate parts, such as an [SVGriddle](/svgriddle/) cell's `polygons()`.

## Slope

[`slope`](/flowlines/api/functions/slope) makes a field that runs straight uphill. It works on any surface, so `slope(hills)` runs up and down some noise, and lines gather along its ridges and valleys.

It's always at right angles to `curl`. Choose whether lines leave a shape's edge or run alongside it:

<Example src="flowlines/inside" label="A star filled with lines, either from its edge or along it" />

<<< @/flowlines/examples/inside.js

Inside a shape, lines from opposite sides meet along the middle and stop there. For rings that are an exact distance from the edge, use [Contourist](/contourist/) instead.

## Mix in noise

Add noise to the distance to bend the lines:

```js
const windblown = slope((x, y) => edge(x, y) + 15 * gusts(x, y))
```

A larger number than 15 bends them more. At some point the noise takes over, and lines no longer start square to the edge.

## Spacing

Normals fan out from a curve that bulges, and run together where it bends in. Lines stop when they get too close, and new ones start where there's room, so you'll get more short lines than with `curl`. Lower [`closest`](/flowlines/guides/spacing#how-even-it-is) to keep more of them whole.

## With obstacles

[`around`](/flowlines/guides/obstacles) is made for `curl`. It levels the ground at an obstacle's edge, so with `slope`, lines meet the obstacle head-on and don't flow past it.
