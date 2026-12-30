# Letters and shapes

`place` spaces out things of different widths along a line. {.lead}

<Example src="contourist/letters" label="A sentence repeated along every ring" />

<<< @/contourist/examples/letters.js

## Placing things

Give [`place`](/contourist/api/classes/Line#place) a list of widths. Each result has an `index` into your list and a `transform` for SVG:

```js
line.place([4, 7, 4], { gap: 2, align: "center" })
```

The transform puts the middle of the thing's base on the line. Draw it centred on x = 0, sitting on y = 0. For text, that's `text-anchor="middle"`.

| Option | |
| --- | --- |
| `gap` | Space between things. |
| `align` | `start`, `center`, `end`, or `justify` to fill the line. |
| `from` | Where to begin. |
| `across` | Lifts them off the line. |
| `repeat` | Starts the list again until the line is full. |
| `maxTurn` | Skips bends tighter than this many radians. |

Things that don't fit are left out, so check the length of the result if you need them all.

## Keeping text readable

- **Upside down?** Use `line.reversed()`. To choose for each line, look at the angle in the middle: `Math.abs(line.at(line.length / 2).angle) > Math.PI / 2`.
- **Piling up at corners?** Set `maxTurn`. Around 0.9 suits most text.
- **Too tall?** `line.gap` is the distance to the next line. On a reversed line it's below the text, not above.
- **Letters too close?** Measure the font you're drawing with. Contourist knows nothing about fonts, so it only has the widths you give it.

## For a plotter

A plotter can't draw `<text>`. [Lettering](/lettering/guides/along-a-line) writes letters as pen strokes, gives you their widths, and draws each one where `place` puts it.
