# Screen or paper

Easel shows a drawing. Penup gets one ready for a pen. Many drawings use both. {.lead}

They're easy to mix up, as both take layers of lines and both can write an SVG file. The difference is what happens to your lines on the way.

| | [Easel](/easel/) | [Penup](/penup/) |
| --- | --- | --- |
| **Made for** | Looking at a drawing | Plotting it |
| **Your lines** | Drawn exactly as you gave them | Cut to the page, joined, reordered, and cleared of ink drawn twice |
| **A layer is** | A style, which can vary from line to line | A pen |
| **Takes** | Points or path data | Points |
| **Fills, opacity and other styles** | Yes | No, as a pen can't draw them |
| **Draws into a page** | Yes, and redraws when you call it again | No |
| **Plotting time** | No | Yes, roughly |

## Which one to use

- **Only for the screen, or a file to print or share:** Easel.
- **Only for a plotter:** Penup.
- **To design on screen, then plot:** Easel while you work, then Penup when it's done.

## Use both

Layers with a `name`, `stroke`, `strokeWidth` and `lines` work in either:

```js
import { draw } from "@liamegan1/easel"
import { plan } from "@liamegan1/penup"

const page = { width: 210, height: 297, unit: "mm", margin: 10 }
const layers = [
  { name: "grid", stroke: "#14303f", strokeWidth: 0.3, lines: grid.strokeLines() },
  { name: "rings", stroke: "#c8432b", strokeWidth: 0.5, lines: drawing.lines },
]

draw(document.querySelector("svg"), layers, page) // while you work
const file = plan(layers, page).toSVG() // when it's done
```

Easel ignores the `margin`, so lines that Penup will cut still show. To see exactly what will be plotted, give Easel the finished layers:

```js
draw(document.querySelector("svg"), plan(layers, page).layers, page)
```

Penup stops with an error if a layer has a `fill` or `attributes`, so leave those layers out of the plot. To fill an area with a pen, use [Cutout's hatching](/cutout/).
