# Your first scatter

Fill a page with dots, then with circles. {.lead}

## Spread some points

[`scatter`](/scatter/api/functions/scatter) needs a shape and a spacing. A shape is a list of loops, so a single one goes in a list:

```js
import { pack, scatter } from "@liamegan1/scatter"

const page = [[10, 10], [200, 10], [200, 287], [10, 287]]
const points = scatter([page], { spacing: 5 })
// [[x, y], …]
```

No two points are closer than `spacing`, in the same units as your page.

## Draw them as dots

A line that ends where it starts draws a dot as wide as the pen. To show them with [Easel](/easel/):

```js
import { draw } from "@liamegan1/easel"

const dots = points.map((point) => [point, point])
draw(document.querySelector("svg"), [{ lines: dots }], { width: 210, height: 297 })
```

[Penup](/penup/) plots them the same way, as single taps of the pen.

## Pack some circles

[`pack`](/scatter/api/functions/pack) needs the smallest and largest radius to use:

```js
const circles = pack([page], { min: 1, max: 12 })
draw(document.querySelector("svg"), [{ lines: circles }], { width: 210, height: 297 })
```

Each circle has a `centre` and a `radius`. It also has `points` and `closed`, so every other package can use it as a line.

## Next

- [Points](/scatter/guides/points) covers shading and placing motifs.
- [Circles](/scatter/guides/circles) covers sizes, gaps and what to draw in them.
