# Using the lines

Get what the turtle drew as points, to fill, cut or plot. {.lead}

<Example src="turtleman/filled" label="Two nine-pointed stars, filled with hatching" />

<<< @/turtleman/examples/filled.js

## Lines

`turtle.lines` lists every line so far, as `{ points, closed, strokeColour, strokeWidth }`. A new one starts whenever the pen lifts or changes. When the turtle comes back to where a line began, that line is closed.

A closed line is a loop, so in a list it's a shape. That's how [Cutout](/cutout/) fills the stars above, and [Contourist](/contourist/), [Flowlines](/flowlines/) and [Scatter](/scatter/) can too.

## Layers

`turtle.layers` has the same lines, sorted by pen. [Easel](/easel/) and [Penup](/penup/) take it as it is:

```js
import { plan } from "@liamegan1/penup"

const plot = plan(turtle.layers, { width: 210, height: 297 })
plot.toSVG() // one numbered layer for each pen
```

Penup also joins lines that meet and puts them in a quicker order. Give the turtle a page in millimetres if you're plotting, as Penup expects them.

## Add lines from elsewhere

`addLineGroup` draws a line from its points, and `addLineGroups` draws a list of them. They use the turtle's pen unless a line has a `strokeColour` or `strokeWidth` of its own, and the turtle doesn't move:

```js
turtle.addLineGroups(hatch([loop], { spacing: 2 }))
```

## Capture a path

Between `startCapture()` and `endCapture()`, moving doesn't draw anything. `endCapture` gives you the points instead:

```js
turtle.startCapture()
turtle.forward(100)
turtle.right(Math.PI / 2)
turtle.forward(50)
const points = turtle.endCapture() // [[x, y], [x, y], [x, y]]
```
