# Your first layers

Draw a few lines in a page, then save them as a file. {.lead}

## Draw something

Start with an empty SVG:

```html
<svg></svg>
```

[`draw`](/easel/api/functions/draw) takes the element, a list of layers and the size of the page:

```js
import { draw } from "@liamegan1/easel"

const page = { width: 100, height: 100 }
const triangle = { points: [[50, 10], [90, 85], [10, 85]], closed: true }

draw(document.querySelector("svg"), [{ lines: [triangle] }], page)
```

It sets the SVG's `viewBox` to the page, so the drawing scales to fit whatever size your CSS gives the element.

## Add another layer

Layers are drawn in order, with the first at the back:

```js
const layers = [
  { name: "sun", lines: ["M35 40A15 15 0 0 1 65 40Z"], fill: "gold", stroke: "none" },
  { name: "hill", lines: [triangle], stroke: "#14303f", strokeWidth: 1 },
]
draw(document.querySelector("svg"), layers, page)
```

A line can be a list of points, an object with `points`, or a string of path data like the sun's.

## Save it

[`toSVG`](/easel/api/functions/toSVG) gives you the same drawing as a file:

```js
import { writeFileSync } from "node:fs"
import { toSVG } from "@liamegan1/easel"

writeFileSync("hill.svg", toSVG(layers, { ...page, unit: "mm" }))
```

## Next

- [Layers](/easel/guides/layers) covers colours, fills and other attributes.
- [In a page](/easel/guides/in-a-page) covers redrawing and clicks.
- [Files](/easel/guides/files) covers sizes, titles and backgrounds.
