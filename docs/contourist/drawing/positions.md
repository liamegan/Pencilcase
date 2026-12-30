# Positions and normals

Every line can tell you where it is, and which way it's going, at any distance along it. {.lead}

<Example src="contourist/normals" label="Ticks along each ring, pointing along its normals" />

<<< @/contourist/examples/normals.js

## Along and across

Everything on a line is measured two ways:

- **Along** is the distance from the line's start.
- **Across** is the distance from the line, along its normal.

The normal points to the line's left as you follow it, which is up for something written along it. On rings, waves and spirals, that's the way the lines step: away from the outline they came from.

```js
const { x, y, normal, tangent, angle, curvature } = line.at(20)
line.every(5) // the same, evenly spaced
line.point(20, 3) // the page position 20 along and 3 across
line.nearest(105, 148) // back from the page to along and across
```

`angle` is in radians, clockwise on screen. SVG's `rotate()` needs degrees, so multiply it by `180 / Math.PI` there.

Distances past the end of a closed line wrap round. An open line carries straight on past its ends.

## Rough lines

On a wobbly line, the direction changes quickly. Pass a `span` to average it over a length of line, such as the width of what you're drawing:

```js
line.at(20, 4)
line.every(5, 4)
```

## Which way it runs

[`reversed()`](/contourist/api/classes/Line#reversed) gives the same line run the other way, which turns the normal round.

## What each line knows

| Property | |
| --- | --- |
| `points`, `closed`, `length` | Its geometry. |
| `kind`, `side` | What it was drawn as, and where. |
| `step`, `distance` | Which step it's on, and how far that is from the outline. |
| `depth` | From 0 at the outline to 1 at the last step on its side. |
| `gap` | Distance to the next step: the room there is to draw in. |
| `whole`, `start`, `source` | Where it came from, if it's [part of a broken line](/contourist/drawing/broken-lines). |

Skeletons belong to no step, so their `step`, `distance` and `gap` are null.

## Lines of your own

The helpers work on any points, not only traced ones:

```js
import { Line } from "contourist"

const line = new Line([[10, 50], [60, 20], [120, 70]])
line.every(5)
```
