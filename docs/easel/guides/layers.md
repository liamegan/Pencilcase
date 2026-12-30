# Layers

A layer is a set of lines that are drawn the same way. {.lead}

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `lines` | | What to draw: a list of lines, or a string of path data. |
| `name` | | What the layer is, to find it by later. |
| `stroke` | `"#000"` | The lines' colour, or `"none"`. |
| `strokeWidth` | page's longer side ÷ 1000 | The lines' width. |
| `fill` | `"none"` | A colour to fill lines with. |
| `attributes` | | More SVG attributes, for the whole layer or for each line. |

## Lines

Every Pencilcase package's lines work as they are:

```js
{ lines: grid.strokes() } // SVGriddle, with true arcs
{ lines: drawing.lines } // Contourist
{ lines: clip(lines, shape) } // Cutout
{ lines: title.lines } // Lettering
```

A list of points or a string of path data is a line too. Those with fewer than two points draw nothing.

## Fills

With a `fill`, a line's own loops cut holes in each other. That's how [SVGriddle's cells](/svgriddle/cells/working-with-cells) keep theirs:

```js
{ lines: grid.cells.map((cell) => cell.path()), fill: "gold", stroke: "none" }
```

Each line is filled on its own, so for a shape with a hole, both loops need to be in one path. A cell's `path()` has them all.

## Style each line

`attributes` can be a function. It's called with each line as you gave it, so it can use anything the line knows, such as the `depth` of Contourist's:

<Example src="easel/fade" label="Rings that get wider and change colour towards the middle of a blob" />

<<< @/easel/examples/fade.js

It's also given the line's index. Whatever it returns goes on that line's path, over the layer's own style.

## Style the whole layer

As an object, `attributes` goes on the layer's group, and can replace what Easel puts there:

```js
{ lines, attributes: { class: "guides", "stroke-dasharray": "2 1", "stroke-linecap": "butt" } }
```

Lines have round ends and corners unless you change them. Names are SVG's own, so it's `stroke-dasharray` and not `strokeDasharray`.
