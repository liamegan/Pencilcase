# Your first flow

Fill a page with lines that follow some noise. {.lead}

## Make a surface

[`noise`](/flowlines/api/functions/noise) gives a height for each point of the page, like a landscape:

```js
import { curl, flow, noise } from "@liamegan1/flowlines"

const hills = noise({ seed: 7, scale: 80 })
hills(105, 148) // a number from about -1 to 1
```

`scale` is roughly how far apart the hills are, in the same units as your page. Change `seed` for a different landscape.

## Turn it into directions

[`curl`](/flowlines/api/functions/curl) gives the direction of level ground at each point, so lines go round the hills like a map's contours:

```js
const field = curl(hills)
```

## Fill a shape

[`flow`](/flowlines/api/functions/flow) needs a shape and a spacing. A shape is a list of loops, so a single one goes in a list:

```js
const page = [[10, 10], [200, 10], [200, 287], [10, 287]]
const lines = flow(field, { shape: [page], spacing: 2 })
```

## Use the lines

Each line is `{ points, closed }`, which every other package takes as it is. To show them with [Easel](/easel/):

```js
import { draw } from "@liamegan1/easel"

draw(document.querySelector("svg"), [{ lines }], { width: 210, height: 297 })
```

To plot them, pass them to [Penup](/penup/) instead.

## Next

- [The functions](/flowlines/getting-started/functions) shows what each one does, and how they fit together.
- [Fields](/flowlines/guides/fields) covers other ways to choose directions.
- [Spacing](/flowlines/guides/spacing) covers varied spacing and dashes.
- [Obstacles](/flowlines/guides/obstacles) covers flowing round things.
