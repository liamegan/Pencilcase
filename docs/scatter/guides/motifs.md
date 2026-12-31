# Motifs

`packMotifs` fits any shapes you draw closely together, without overlaps. {.lead}

<Example src="scatter/leaves" label="Leaves of many sizes, turned to fit closely together" />

<<< @/scatter/examples/leaves.js

## Describe a motif

A motif is a shape: a list of loops, as anywhere else in Pencilcase.

```js
const square = [[[0, 0], [10, 0], [10, 10], [0, 10]]]
packMotifs([page], [square], { min: 0.5, max: 2 })
```

To draw more than its outline, such as a leaf's veins, add `lines`. Only the shape is used to fit it, so keep the lines inside:

```js
const leaf = { shape: [outline], lines: [vein, anotherVein] }
```

Draw motifs at any size, anywhere. `min` and `max` are multiples of what you drew.

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `min` | | The smallest scale. 1 is the size you drew it. |
| `max` | | The largest scale. |
| `gap` | `0` | The least space between motifs, and at the shape's edge. |
| `rotate` | `true` | Turns motifs to fit. Without it, they stay the way up you drew them. |
| `seed` | `1` | A whole number. Each one gives a different result. |

The largest motifs go in first, then smaller ones fill the room between them.

## Mix several

Each place gets one of your motifs at random. Smaller and thinner ones turn up more often, as they fit in more places. Motifs can go inside the holes of others too:

<Example src="scatter/nested" label="Stars packed with rings, with more stars inside the rings" />

<<< @/scatter/examples/nested.js

## Use the result

You get a list of placements:

| Member | What it gives you |
| --- | --- |
| `lines` | The finished lines, ready for [Easel](/easel/) or [Penup](/penup/) |
| `motif` | Which motif it is, by its place in your list |
| `position` | Where the motif's own `[0, 0]` is on the page |
| `scale` | Its size, as a multiple of what you drew |
| `rotation` | How far it's turned, in radians, clockwise on screen |

To draw something else in its place, such as an SVG symbol, use the last three:

```js
const degrees = (rotation * 180) / Math.PI
`<use href="#leaf" transform="translate(${position}) rotate(${degrees}) scale(${scale})" />`
```

## Leave room around something

As with [circles](/scatter/guides/circles#leave-room-around-something), add an obstacle's outline to the shape.

## Speed

This is slower than packing circles. An A4 page of three motifs, about 600 in all, took about 1.6 seconds when we timed it. A larger `min` makes the most difference. Very thin motifs take longest, as there are more places to look.

If your motifs are nearly round, [`pack`](/scatter/guides/circles) is much quicker: draw one in each circle.
