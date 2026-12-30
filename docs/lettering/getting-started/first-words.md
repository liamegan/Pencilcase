# Your first words

Write a title, and put it in a file for a plotter. {.lead}

## Write something

[`write`](/lettering/api/functions/write) takes your text and a size:

```js
import { write } from "@liamegan1/lettering"

const title = write("Rings & Rivers", { size: 12, x: 105, y: 280, align: "center" })
```

`x` and `y` say where it goes. `y` is the baseline, which the letters sit on. Lengths can be in any unit, and these suit an A4 page in millimetres.

## Draw it

`title.lines` holds every stroke, each with its `points`. [Penup](/penup/) turns them into a file:

```js
import { writeFileSync } from "node:fs"
import { plan } from "@liamegan1/penup"

const plot = plan([{ name: "title", lines: title.lines }], { width: 210, height: 297 })
writeFileSync("title.svg", plot.toSVG())
```

To show them on a page instead, make a path from each:

```js
const paths = title.lines.map(({ points, closed }) => `<path d="M${points.join("L")}${closed ? "Z" : ""}" />`)
```

Give the paths a stroke and no fill.

## Make it fit

`title.width` is how wide the text is. Sizes scale evenly, so you can work out the one that fills a space:

```js
const { width } = write("Rings & Rivers", { size: 1 })
const size = 180 / width
```

## Next

- [Setting text](/lettering/guides/setting-text) covers alignment, wrapping and spacing.
- [Along a line](/lettering/guides/along-a-line) covers text on curves.
- [Fonts](/lettering/guides/fonts) covers scripts, serifs and other styles.
