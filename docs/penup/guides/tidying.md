# Tidying lines

Five steps get lines ready, and you can change any of them or turn it off. {.lead}

Untick a step to see what it does. The dashes show the pen travelling between lines.

<Example src="penup/steps" label="A honeycomb, with dashes where the pen travels between lines" />

<<< @/penup/examples/steps.js

## The steps

They run in this order, on each layer:

| Option | Default | What it does |
| --- | --- | --- |
| `margin` | `0` | Cuts off anything outside the page, less this margin. |
| `simplify` | `0.02` | Drops points this close to the line without them. |
| `dedupe` | `{ tolerance: 0.05, minOverlap: 1 }` | Removes ink drawn twice. |
| `join` | `0.05` | Joins lines whose ends are this close. |
| `order` | `{ rotateClosed: true }` | Draws the nearest line next, from whichever end is closer. |

The defaults suit millimetres. If you work in another `unit`, change the distances to match.

Set a step to `false` to leave it out:

```js
plan(layers, { width: 210, height: 297, order: false })
```

## Lines doubled on purpose

If you draw a line twice to make it darker, `dedupe` removes the second pass. Set it to `false` to keep both.

`dedupe` only looks within a layer. You can also put the second pass in a layer of its own.

## Short overlaps

Where lines only overlap briefly, cutting one would mean lifting the pen for very little. `minOverlap` is the shortest stretch worth removing.

## Where the pen starts

`order` starts from `home`, which is the top-left corner, `[0, 0]`, unless you set it. The pen returns there after each layer.

A closed line can start anywhere along it, so `order` picks the point nearest the pen. Set `rotateClosed` to `false` to keep your own starting points, for example to line up the marks where the pen lands.

Always drawing the nearest line isn't the shortest route there is, but it's quick and usually removes most of the travel.

## One step on its own

`simplify`, `dedupe`, `join` and `order` are also functions. Each takes lines and returns new ones:

```js
import { join, order } from "@liamegan1/penup"

const tidied = order(join(lines, 0.1), { home: [0, 297] })
```
