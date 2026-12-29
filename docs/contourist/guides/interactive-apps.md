# Interactive apps

Contourist has no interaction of its own, but it's quick enough to run as a slider moves. {.lead}

## Reuse the slow parts

`trace` starts from nothing every time. [`createTracer`](/contourist/api/functions/createTracer) gives you a `trace` that remembers how far everything is from the shape, which is the slow part:

```js
const tracer = createTracer()
const shape = fromPolygons(points)

slider.addEventListener("input", () => {
  const { lines } = tracer.trace(shape, { width: 210, height: 297, spacing: slider.valueAsNumber })
  path.setAttribute("d", lines.map((line) => line.path()).join(""))
})
```

Make the shape once and keep it. A new shape is always measured again, even if it looks the same.

A tracer remembers one drawing. Use a tracer each if you're drawing several shapes.

## What's quick and what isn't

| Change | Has to redo |
| --- | --- |
| Spacing, kinds of line, gaps, wobble, length, twist | Only the lines |
| `smooth`, `noise` | The distortion, then the lines |
| `from` | The waves, then the lines |
| The shape, obstacle, page or `resolution` | Everything |

While something is being dragged, drop the `resolution` to 256, then draw it properly once it's let go.

## Use few elements

Join lines that look the same into one path, as above. A group of 1,000 elements is much slower to update than one long path.

## Find a line under the pointer

Convert the pointer's position to page units, then ask each line how far away it is:

```js
const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
  svg.getScreenCTM().inverse()
)
const distanceTo = (line) => Math.abs(line.nearest(x, y).across)
const closest = lines.reduce((a, b) => (distanceTo(a) < distanceTo(b) ? a : b))
```
