# Clipping

`clip` cuts lines where they cross a shape's edge, and keeps one side. {.lead}

<Example src="cutout/clip" label="Waves cut to the inside or the outside of a star" />

<<< @/cutout/examples/clip.js

## Keep the inside or the outside

`keep` is `"inside"` unless you change it. Use `"outside"` to clear a space, such as for a title.

A closed line that's cut becomes an open one. A line that isn't cut is kept as it was, still closed.

## Lines along the edge

Lines that run along the shape's edge count as inside. So clipping a grid to one of its cells keeps the cell's own outline, and `"outside"` leaves the outline out.

## Short pieces

Cutting can leave pieces too short to be worth a pen lift. `minLength` drops any shorter than 0.2, which suits millimetres. Lines that weren't cut always stay, however short they are.

## Your own hatching

Any lines will do, so you can fill a shape with whatever you like: waves, a spiral, or lines from another package. Draw them across the whole page and clip them.
