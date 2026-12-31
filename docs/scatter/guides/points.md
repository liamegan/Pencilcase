# Points

`scatter` spreads points evenly, without the rows of a grid or the clumps of random numbers. {.lead}

<Example src="scatter/even" label="Evenly spread dots, with sliders for their spacing and seed" />

<<< @/scatter/examples/even.js

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `spacing` | | The least distance between points, or a function of `(x, y)` that gives it. |
| `seed` | `1` | A whole number. Each one gives a different result. |

## Shade with spacing

Give `spacing` a function of `(x, y)`. Closer dots look darker:

<Example src="scatter/stipple" label="A ball shaded with dots, with a slider for contrast" />

<<< @/scatter/examples/stipple.js

Two points are kept apart by the average of their spacings, so the change from close to sparse is gradual.

To leave a part empty, return `Infinity` there, or anything that isn't above 0.

## Place something on each point

Points at least twice a motif's radius apart leave room for one on each:

<Example src="scatter/motifs" label="Small stars scattered inside a blob" />

<<< @/scatter/examples/motifs.js

A point can be right on the shape's edge, so a motif there would stick out. This example uses [Flowlines' `distance`](/flowlines/guides/normals#distance) to leave a margin.

To fit motifs closely together, use [`packMotifs`](/scatter/guides/motifs) instead.

## Speed

Half the spacing gives about four times as many points, and takes at least four times as long. An A4 page at 1 mm has about 33,000 points, which took about half a second when we timed it.
