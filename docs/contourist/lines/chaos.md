# Gaps, wobble and noise

Break lines up with rules you write, and shake them by hand-drawn amounts. {.lead}

<Example src="contourist/gaps" label="Rings broken up by a rule you choose" />

<<< @/contourist/examples/gaps.js

## Gaps

`gaps.start` and `gaps.end` say how much to leave out at the first step and the last, from 0 to 1. `gaps.size` is roughly how long each gap is, and `gaps.pen` decides where they fall.

| Rule | Gaps |
| --- | --- |
| `pens.drift` | Come and go along each line. |
| `pens.stutter` | Bursts of quick lifts between clean strokes. About half as many as you ask for. |
| `pens.patches` | Holes that spread across neighbouring lines. |
| `pens.tired` | Grow towards the end of each line. |

## Write your own rule

A rule is a function that's asked at points all along every line. Return true to draw, or false to lift the pen:

```js
const pen = ({ along, size, gaps, wander }) => wander(along / size) > gaps
```

- **`wander(v)`** is smooth noise along the line, spread evenly from 0 to 1. Because it's even, comparing it with `gaps` leaves out about that share.
- **`patch(x, y)`** is the same across the page, so neighbouring lines break together.
- **`along`**, **`length`**, **`step`**, **`time`**, **`x`** and **`y`** say where the point is, and **`random`** is fixed for each line.

[`PenPoint`](/contourist/api/interfaces/PenPoint) lists everything.

Gaps cut a line into real, separate lines. [Broken lines](/contourist/drawing/broken-lines) shows how to draw across them.

## Wobble

`wobble` shakes the finished lines. `start` and `end` are the furthest a point may stray, `size` is how big the wobbles are, and `vary` is how differently neighbours move.

A strong wobble can make lines touch. To warp lines without that, use `noise`, which changes the steps instead of the finished lines.

## Growing and reseeding

`buildUp` bends how gaps and wobble grow from start to end. Above 1, lines stay clean for longer. Change `seed` for a different arrangement of everything random.
