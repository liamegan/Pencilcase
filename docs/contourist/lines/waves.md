# Waves and obstacles

Lines can leave from only some sides of a shape, bend round what's in the way, and stop where they meet. {.lead}

<Example src="contourist/waves" label="Lines leaving the sides of a blob that face a chosen way" />

<<< @/contourist/examples/waves.js

## Choosing sides

Set `from` to an object. `facing` is a direction in radians clockwise from up, and `spread` is how far off it a side may face. Facing 0 with a spread of `Math.PI / 3` takes every part of the outline within 60° of facing straight up.

If no side faces that way, there are no lines.

## Leaving the shape

Waves stop at the shape's other sides unless `stopAtWalls` is false. Then they cross the whole page, and only the chosen sides themselves are in the way.

`outside` gives the lines beyond the outline rules of their own. Anything you leave out is the same as inside:

```js
trace(shape, {
  width: 210,
  height: 297,
  spacing: 3,
  from: { facing: 0, stopAtWalls: false },
  outside: { draw: ["hatching"], spacing: 8 },
})
```

Each line's `side` is then `"inside"` or `"outside"`.

## Obstacles

An `obstacle` is a second shape that lines can't cross. Drag the circle:

<Example src="contourist/obstacle" label="Waves bending round a circle you can drag" />

<<< @/contourist/examples/obstacle.js

Set `from.obstacle` to true to send lines out from the obstacle as well. Obstacles work with rings too, where they act like a hole.

::: info
Spirals and `smooth` need whole rings, so they don't work with waves.
:::
