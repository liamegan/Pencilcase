# Along a line

Every letter can be drawn on its own, wherever you like. {.lead}

<Example src="lettering/along" label="A sentence repeated along every ring of a blob" />

<<< @/lettering/examples/along.js

## Letter by letter

`letters` has one entry for each character, spaces included. Its `width` is the room it needs, and [`at`](/lettering/api/interfaces/Letter) draws it by the middle of its base:

```js
const [letter] = write("R", { size: 20 }).letters
letter.at({ x: 105, y: 148, angle: Math.PI / 6 })
```

`angle` is in radians, clockwise from level.

Contourist's [`place`](/contourist/drawing/placing) works out those places along a line, and `at` takes what it gives you as it is. Its page has tips for keeping text readable.

## Bend whole words

`at` keeps each letter rigid. To bend the letters themselves, write the text at 0, 0 and pass its points to Contourist's [`warp`](/contourist/drawing/warping):

```js
const { lines } = write("Rings & Rivers", { size: 8 })
// Finish off any closed strokes, as warp takes lists of points.
const strokes = lines.map(({ points, closed }) => (closed ? [...points, points[0]] : points))
const bent = ring.warp(strokes, { along: 20 })
```
