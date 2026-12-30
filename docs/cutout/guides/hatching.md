# Hatching

`hatch` fills a shape with straight parallel lines. {.lead}

<Example src="cutout/hatch" label="A star with a star-shaped hole, filled with parallel lines" />

<<< @/cutout/examples/hatch.js

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `spacing` | | The distance between lines. You have to give this one. |
| `angle` | `0` | In radians, clockwise from level. |
| `anchor` | `"page"` | What the lines are measured from. |
| `offset` | `0.5` | How far the lines sit from the anchor, as a share of the spacing. |
| `connect` | `false` | Joins neighbouring lines into a zigzag. |
| `minLength` | `0.2` | Drops lines shorter than this. |

## Lining up

Lines are measured from the corner of the page. Separate shapes with the same spacing and angle line up, as if one sheet of lines showed through them all.

Set `anchor` to `"shape"` to centre the lines in each shape instead, or to a point to measure from there.

`offset` moves the lines half a spacing from the anchor. That helps to keep them off the edges of shapes drawn on whole numbers.

## Cross-hatching

Hatch the shape twice:

```js
const lines = [
  ...hatch(shape, { spacing: 2, angle: Math.PI / 4 }),
  ...hatch(shape, { spacing: 2, angle: -Math.PI / 4 }),
]
```

## Fewer pen lifts

Every other line runs backwards, so the pen has less far to travel. `connect` goes further and draws the short strokes between them too, wherever they fit inside the shape. It breaks where the next line is more than two spacings away.

Those strokes follow the shape's edge, so they show. Leave `connect` off for a clean edge.
