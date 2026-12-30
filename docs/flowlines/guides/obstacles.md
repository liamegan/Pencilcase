# Obstacles

Make the flow part in front of something, pass each side and meet again behind it. {.lead}

<Example src="flowlines/rocks" label="Lines flowing round three rocks" />

<<< @/flowlines/examples/rocks.js

## Bend the surface

[`around`](/flowlines/api/functions/around) takes a surface and gives you a bent one, so it goes inside `curl`:

```js
const field = curl(around(hills, rocks, { reach: 12 }))
```

`reach` is how far from an obstacle the flow starts to bend. A small reach squeezes lines close to its edge. A larger one is gentler.

It can't bend a field made with `angles`, as that has no surface. With `slope`, lines meet the obstacle [head-on](/flowlines/guides/normals#with-obstacles).

## Leave the obstacles empty

`around` only bends the flow. To keep lines out of the obstacles, add them to the shape as holes:

```js
flow(field, { shape: [outline, ...rocks], spacing: 2 })
```

This works when each obstacle is inside the outline. If one crosses the edge, use `stopAt` or [Cutout](/cutout/) to clear it instead.

## What can be an obstacle

Each obstacle is a loop, or a list of loops if it has holes or separate parts. These all work:

```js
around(hills, [rock], { reach: 12 }) // your own points
around(hills, [cell.polygons()], { reach: 12 }) // an SVGriddle cell
around(hills, drawing.lines.filter((line) => line.step === 1), { reach: 12 }) // Contourist's rings
```

Obstacles that touch or overlap count as one, and the flow goes round them together. Where there's a gap, some of it goes through.

Lines bunch up in a narrow gap, so those that don't fit stop in front of it.
