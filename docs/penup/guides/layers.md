# Layers and pens

Each layer is everything one pen draws. {.lead}

<Example src="penup/pens" label="A grid drawn with one pen, and rings inside some of its cells with another" />

<<< @/penup/examples/pens.js

## Describe a pen

| Option | Default | What it's for |
| --- | --- | --- |
| `lines` | | What to draw. |
| `name` | `"pen"` | Shown in your plotter's software. |
| `stroke` | `"#000"` | The colour on screen. |
| `strokeWidth` | `0.3` | The width on screen, in the page's units. |

The colour and width don't change what's plotted. Match them to your real pens to see how the drawing will look. [Easel](/easel/) takes the same layers, so you can use it to show a plot in a page.

## Order them

Layers are plotted in the order you list them. Putting light colours first helps keep them clean.

Each layer is tidied on its own, so lines never move from one to another. A line that's in two layers is drawn by both pens.

## In the SVG

Every layer becomes an Inkscape layer with a number and its name, such as `1-grid` and `2-rings`. AxiDraw's software can use the number to plot one layer at a time, so you can change pens between them.

## Split lines yourself

Lines can be joined into longer ones, so anything else you had on them is dropped. To colour lines by a value, such as the `depth` of Contourist's lines, split them into layers first:

```js
const layers = [
  { name: "outer", stroke: "#14303f", lines: drawing.lines.filter(({ depth }) => depth < 0.5) },
  { name: "inner", stroke: "#c8432b", lines: drawing.lines.filter(({ depth }) => depth >= 0.5) },
]
```
