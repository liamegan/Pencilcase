# Your own noise

Noise is only a function, so you can write your own or build on the one that's included. {.lead}

## What it needs to do

Take `(x, y)` in your page's units, and return a number:

```js
const waves = (x, y) => Math.sin(x / 20) + Math.cos(y / 15)

flow(curl(waves), { shape, spacing: 2 })
```

For good lines, it should also be:

- **Repeatable.** The same point must always give the same number, so don't call `Math.random()` inside it.
- **Smooth.** [`curl`](/flowlines/api/functions/curl) follows the slope, so a sudden jump or crease puts a kink in the lines.

The range is up to you. With `curl`, making a surface taller doesn't change its lines. It only matters when you add surfaces together, or turn the number into an angle.

## Write one from scratch

This is value noise. It gives each corner of a grid a random height, and blends between them:

<Example src="flowlines/own-noise" label="Lines following value noise" />

<<< @/flowlines/examples/own-noise.js

`random` always gives the same number for the same corner and seed. `ease` flattens the blend at each corner. Without it, you'd see the grid as creases in the lines.

The hills sit on the corners of the grid, which gives value noise its boxy look. The noise that's included gives each corner a random slope instead of a height, so its hills fall in less regular places.

## Fractal noise (FBM)

Fractal Brownian motion, or FBM, adds up layers of noise. The first has the big hills, and each one after it adds finer, fainter detail.

[`noise`](/flowlines/api/functions/noise) does a simple version of this itself, with its `octaves` option. Build your own from single octaves when you want to control how the layers change:

<Example src="flowlines/fbm" label="Lines following four layers of noise, with sliders for how they add up" />

<<< @/flowlines/examples/fbm.js

- **`octaves`** is how many layers there are. Each takes more time to draw.
- **`gain`** is how strong each layer is next to the one before. Higher is rougher.
- **`lacunarity`** is how much finer each layer is than the one before.

A `gain` of 0.5 and a `lacunarity` of 2 are the usual choices, and are what the `octaves` option uses.

`curl` brings out fine detail, because small hills can be as steep as big ones. If the lines break up into small loops, lower the gain or the number of octaves.

## Change the shape of it

Any sums you do on the result make a new surface. These use `hills`, made with `noise`:

```js
// Bend the page before looking up the noise, for folds and streaks.
const warpX = noise({ scale: 60, seed: 20 })
const warpY = noise({ scale: 60, seed: 21 })
const warped = (x, y) => hills(x + 30 * warpX(x, y), y + 30 * warpY(x, y))

// Stretch it sideways, for longer lines across the page.
const stretched = (x, y) => hills(x / 3, y)
```

## Use another library

Most noise libraries work on a scale of about 1, so divide by the size you want. With [simplex-noise](https://www.npmjs.com/package/simplex-noise):

```js
import { createNoise2D } from "simplex-noise"

const simplex = createNoise2D()
const hills = (x, y) => simplex(x / 80, y / 80)
```

Pass `createNoise2D` a seeded random function if you want the same drawing each time.
