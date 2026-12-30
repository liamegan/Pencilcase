# Fields

A field gives a direction for each point of the page. {.lead}

It's any function that takes `(x, y)` and returns `[dx, dy]`:

```js
const swirl = (x, y) => [148 - y, x - 105] // circles round (105, 148)
flow(swirl, { shape, spacing: 3 })
```

Only the direction matters, not the length. Lines stop where both numbers are 0, or where the field runs into a point.

## From angles

[`angles`](/flowlines/api/functions/angles) makes a field from angles in radians. 0 points right, and larger angles turn clockwise on screen:

```js
angles(Math.PI / 4) // straight lines, down to the right
angles((x, y) => x / 50) // turning as they go across
angles((x, y) => hills(x, y) * Math.PI) // turned by noise
```

Lines from angles can run together or fan out. Some stop where they get too close, and others start where there's room.

## From a surface

[`curl`](/flowlines/api/functions/curl) follows the contours of a surface, which is any function that returns a number for each point. Lines from it don't run into a point or out of one. They go round, or carry on to the edge.

Add surfaces together to mix them. A steady tilt flows straight across, and noise makes it wander:

```js
const tilted = (x, y) => y + 25 * hills(x, y)
curl(tilted)
```

A larger number than 25 wanders more, until the flow breaks up into swirls.

[`slope`](/flowlines/api/functions/slope) goes straight up and down a surface instead, at right angles to `curl`. [Normals](/flowlines/guides/normals) covers that, and how to use it with a shape's edge.

## Noise

| Option | Default | What it does |
| --- | --- | --- |
| `scale` | | Roughly how far apart the hills are. You have to give this. |
| `seed` | `1` | A whole number. Each gives different noise. |
| `octaves` | `2` | Layers of detail. Each is half the size of the one before, and half as strong. |

Use 1 octave for long smooth curves, and 3 or more for rougher ones.

[`noise`](/flowlines/api/functions/noise) is only a function, so you can use it for other things too, such as the spacing. You can also [write your own](/flowlines/guides/noise).

## A field for each cell

A field can change from one shape to the next. This turns the same noise further round for each of a grid's cells:

<Example src="flowlines/cells" label="A grid whose cells are filled with lines that flow in different directions" />

<<< @/flowlines/examples/cells.js
