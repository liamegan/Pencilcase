# Precision and speed

How close the lines are to where they should be, and what to change if that isn't close enough. {.lead}

## Resolution

Contourist measures distances on a grid of samples, then finds lines between them. `resolution` is how many samples fit along the page's longer side, 512 by default.

Lines land well within a quarter of a sample of their true place: about 0.15 mm on an A4 page. Details smaller than a sample or two are lost. Raise the resolution for small text or very close spacing.

Doubling it takes about four times as long, though spacing and styles stay quick with [a tracer](/contourist/guides/interactive-apps).

## Waves behind things

Waves are as exact as rings wherever they can see the side they left. Where they've bent round a corner or an obstacle, they can be off by a few samples. The lines are still smooth and evenly spaced.

## Tolerance

`tolerance` is how far a line may stray when points it doesn't need are dropped. The default is a small part of a sample. Set it to 0 to keep every point, or raise it for smaller files.

Directions are smoothed between points, so normals turn steadily along a curve even when it has few of them. Bends sharper than 40° count as corners and stay sharp.

## Path data

`path()` and `toSVG()` round to two decimal places. If your page is only a few units across, such as inches, ask for more: `line.path(4)` or `toSVG({ decimals: 4 })`. Points and measurements aren't rounded.
