# The functions

There are seven functions, and what one gives you goes into the next. {.lead}

| Function | Takes | Gives you |
| --- | --- | --- |
| [`noise`](#noise) | a scale and a seed | a surface |
| [`distance`](#distance) | a shape | a surface |
| [`around`](#around) | a surface and some obstacles | a bent surface |
| [`curl`](#curl) | a surface | a field that runs along it |
| [`slope`](#slope) | a surface | a field that runs up it |
| [`angles`](#angles) | an angle, or a function that returns one | a field |
| [`flow`](#flow) | a field and a shape | lines |

A **surface** gives a number for each point of the page, like the height of a landscape. A **field** gives a direction for each point. Both are plain functions of `(x, y)`, so you can swap in your own at any step.

There are two ways through:

- **From a surface:** `noise` or `distance`, then `curl` or `slope`, then `flow`. Put `around` before `curl` if there's something in the way.
- **From angles:** `angles`, then `flow`.

The drawings below use the same noise and the same circle, so you can see what each step does to them.

## noise

Makes a surface of smooth hills and valleys. Here, bigger dots are higher ground:

<Example src="flowlines/show-noise" label="Dots that are bigger where the noise is higher" :height="260" />

```js
const hills = noise({ seed: 7, scale: 60 })
```

[Your own noise](/flowlines/guides/noise) covers building on it or replacing it. All its options are in [the reference](/flowlines/api/functions/noise).

## distance

Makes a surface from a shape: how far each point is from its edge. It's negative inside, so the smallest dots are in the middle:

<Example src="flowlines/show-distance" label="Dots that get bigger further from a circle's centre" :height="260" />

```js
const edge = distance([rock])
```

Use it to draw lines that follow a shape's edge, or stand out from it. See [Normals](/flowlines/guides/normals) or [the reference](/flowlines/api/functions/distance).

## around

Bends a surface near obstacles, so that the ground is level all the way round each one's edge. Compare the dots beside the circle with the same place in the noise:

<Example src="flowlines/show-around" label="The same dots, evened out around a circle" :height="260" />

```js
const bent = around(hills, [rock], { reach: 20 })
```

It does nothing you'd notice until `curl` turns it into directions. [Obstacles](/flowlines/guides/obstacles) shows it at work, and [the reference](/flowlines/api/functions/around) has the details.

## curl

Turns a surface into a field that runs along level ground, so it circles hills and valleys without climbing them:

<Example src="flowlines/show-curl" label="Arrows circling the hills and valleys of the noise" :height="260" />

```js
const field = curl(hills)
```

Use it when you want lines that swirl and go round. See [Fields](/flowlines/guides/fields#from-a-surface) or [the reference](/flowlines/api/functions/curl).

## slope

Turns a surface into a field that runs straight uphill. Each arrow is a quarter turn from the one `curl` gives:

<Example src="flowlines/show-slope" label="Arrows pointing up the hills of the noise" :height="260" />

```js
const field = slope(hills)
```

Use it with `distance` for lines that stand out from a shape, like fur. See [Normals](/flowlines/guides/normals) or [the reference](/flowlines/api/functions/slope).

## angles

Makes a field from angles in radians, either one for the whole page or a function that gives one for each point. This turns the arrows by the height of the noise:

<Example src="flowlines/show-angles" label="Arrows that turn smoothly with the noise" :height="260" />

```js
const field = angles((x, y) => hills(x, y) * Math.PI)
```

Use it when you know which way lines should go, such as straight across or leaning one way. See [Fields](/flowlines/guides/fields#from-angles) or [the reference](/flowlines/api/functions/angles).

## flow

Fills a shape with evenly spaced lines that follow a field. It's the only one that gives you something to draw:

<Example src="flowlines/show-flow" label="Lines following the noise and flowing round a circle" :height="260" />

```js
const field = curl(around(hills, [rock], { reach: 20 }))
const lines = flow(field, { shape: [outline, rock], spacing: 2 })
```

The rock is in the shape as well, as a hole, to keep lines out of it. [Spacing](/flowlines/guides/spacing) covers its options, and they're all in [the reference](/flowlines/api/functions/flow).
