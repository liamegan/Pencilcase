# Setting text

Align it, wrap it and space it out. {.lead}

<Example src="lettering/wrap" label="A sentence wrapped over several lines" />

<<< @/lettering/examples/wrap.js

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `size` | | The font size. Capitals are about two thirds of it. You have to give this one. |
| `x`, `y` | `0` | Where the first line of text sits. `y` is its baseline. |
| `align` | `"start"` | Which part of each line of text goes at `x`: `"start"`, `"center"` or `"end"`. |
| `lineHeight` | `1.4` | The distance between lines of text, as a multiple of the size. |
| `letterSpacing` | `0` | Extra space between letters. |
| `maxWidth` | | Wraps the text between words. |
| `flatness` | `0.05` | How far the short straight lines in a curve may stray from it. |
| `font` | Relief | A font from `readFont`. |
| `missing` | `"throw"` | `"skip"` leaves a gap for characters the font doesn't have. |

## Lines of text

A line break in your text starts a new line. `maxWidth` wraps between words too, and a single word that's wider stays whole.

With `align`, `x` is where each line starts, or its middle or its end.

## Characters it doesn't have

Relief covers most languages written in the Latin alphabet. Anything it doesn't have gives an error that names it, as a missing letter is easy to overlook until it's on paper.

Set `missing` to `"skip"` to leave a gap instead, such as for text that people type in.

## Smoother curves

Curves are made of short straight lines. They stray from the true curve by at most `flatness`, which suits millimetres. Use a smaller number if you work in inches, or plan to make the text bigger afterwards.
