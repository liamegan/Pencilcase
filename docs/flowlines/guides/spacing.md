# Spacing

`spacing` is how far apart lines are. It can be a number, or change across the page. {.lead}

<Example src="flowlines/spacing" label="Lines that are close together on the left and further apart on the right" />

<<< @/flowlines/examples/spacing.js

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `shape` | | The area to fill, as a list of loops. |
| `spacing` | | The distance between lines, or a function of `(x, y)` that gives it. |
| `closest` | `0.5` | How near a line may get to another before it stops, as a share of the spacing. |
| `minLength` | the spacing | Drops lines shorter than this. |
| `maxLength` | none | The longest a line may be. The flow carries on after a gap, as dashes. |
| `seeds` | the middle | Points to start the first lines from. |
| `stopAt` | none | A function of `(x, y)`. Lines end wherever it returns true. |

## Vary it

Give `spacing` a function of `(x, y)`. Closer lines look darker, so this is how to shade a drawing.

To leave a part empty, return `Infinity` there, or anything that isn't above 0:

```js
flow(field, { shape, spacing: (x, y) => (y < 50 ? 2 : Infinity) })
```

## How even it is

New lines start a full `spacing` from the others. As they grow they can drift closer, and `closest` sets how close is too close. At `0.5`, a line stops when it's half the spacing from another.

Closer to 1 looks more even, but gives more lines that are shorter. Closer to 0 gives longer lines, with more variation between them. For a plotter, longer lines mean fewer pen lifts.

## Dashes

`maxLength` cuts the flow into dashes. After each one there's a gap of up to one spacing, then the flow carries on.

## Choose where lines start

The first line starts in the middle of the shape, and the rest spread out from it. Lines near the start tend to be the longest, so use `seeds` to start from the part that matters most:

```js
flow(field, { shape, spacing: 2, seeds: [[40, 60], [150, 200]] })
```

## Speed

Half the spacing takes about four times as long. If a slider feels slow, draw with a wider spacing while it moves.
