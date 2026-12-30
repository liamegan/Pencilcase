# Bending artwork

`warp` bends flat artwork so it follows a line. {.lead}

<Example src="contourist/warp" label="A leaf pattern bent along waves" />

<<< @/contourist/examples/warp.js

## Drawing flat

Draw as if the line were straight and level. x runs along it, y = 0 is on it, and negative y is above it, as in SVG text. Artwork is a list of lines, each a list of points:

```js
const zigzag = Array.from({ length: 40 }, (_, i) => [i * 3, i % 2 ? -4 : 0])
const [bent] = line.warp([zigzag])
```

Straight edges get extra points where they need to curve. Set `closed` if the artwork is made of outlines, so that the closing edge bends as well.

`along`, `across` and `scale` move and size the artwork, so one drawing can be used many times.

## Letters

[Lettering](/lettering/guides/along-a-line#bend-whole-words) writes text as pen strokes, ready to warp.

For outlines, a font library such as [opentype.js](https://opentype.js.org) gives you letters as paths. Turn the curves into points, then warp them. Whole words bend smoothly, where `place` keeps each letter rigid.

## Lines beside lines

[`offset`](/contourist/api/classes/Line#offset) gives a line that runs alongside another:

```js
const band = [-1, 0, 1].map((across) => line.offset(across))
```

Where a bend is too tight, the loops it would make are cut out. If nothing is left, such as inside a tiny ring, it returns null.

[`slice`](/contourist/api/classes/Line#slice) takes part of a line. Both give you lines with all the same helpers.

## Tight corners

Artwork taller than a bend's radius overlaps itself on the inside of that bend. Keep it shorter than `line.gap`, and leave out places where the line turns sharply:

```js
const isGentle = ({ along }) => Math.abs(line.at(along, 8).curvature) < 0.1
line.every(8).filter(isGentle)
```

## Your own effects

`line.point(along, across)` is what `warp` does to every point. Use it directly to make artwork taper, sway or fade as it goes:

```js
const wave = Array.from({ length: 200 }, (_, i) => {
  const along = (i / 199) * line.length
  return line.point(along, Math.sin(along) * line.gap * 0.4)
})
```
