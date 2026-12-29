# Kinds of line

`draw` picks what to make: rings, spirals, hatching, skeletons, the outline, or several at once. {.lead}

<Example src="contourist/kinds" label="One shape drawn with the kind of line you choose" />

<<< @/contourist/examples/kinds.js

| `draw` | Lines |
| --- | --- |
| `"rings"` | One at each step. This is the default. |
| `"spiral"` | The rings joined into one continuous line. A shape that splits gets a spiral for each part. |
| `"hatching"` | Short strokes that cross the rings. Set them with `hatch`. |
| `"skeleton"` | Where rings collapse, or where waves meet. Raise `prune` to trim small branches. |
| `"outline"` | The shape's edge. Rings already include it as their first step. |

Pass a list to combine them, and use each line's `kind` to tell them apart:

```js
trace(shape, { width: 210, height: 297, draw: ["hatching", "skeleton"] })
```

## Spacing

`spacing` is the distance between steps, and `growth` multiplies it after each one. `maxSteps` stops early.

```js
trace(shape, { width: 210, height: 297, spacing: 1, growth: 1.2 })
```

## Changing the steps

- **`smooth`** rounds corners off more the deeper the lines go.
- **`noise`** warps the lines like wood grain, more the deeper they go.
- **`twist`** turns each step a little further than the last.

`smooth` and `noise` never make rings cross. `twist` can, and may carry lines off the page.

## Drawing only part of each line

`length` draws a share of each line, which can change from the first step to the last. This fades lines away as they step in:

```js
trace(shape, { width: 210, height: 297, length: { start: 1, end: 0.1, from: 0.5, vary: 0.3 } })
```

`from` picks which part to keep, and `vary` moves it at random.
