# Your first drawing

Draw a square, then a flower made of squares. {.lead}

## Make a turtle

A [`Turtleman`](/turtleman/api/classes/Turtleman) starts in the middle of its page, facing right, with its pen down:

```js
import { Turtleman } from "turtleman"

const turtle = new Turtleman({ width: 600, height: 400, strokeColour: "blue" })
```

## Put it in a page

Add its `element` to your page. It updates by itself as the turtle draws, and shows a download link when you point at it:

```js
document.body.append(turtle.element)
```

In Node, skip this and use `turtle.toSVG()` at the end.

## Move and turn

Angles are in radians, so a quarter turn is `Math.PI / 2`:

```js
const square = (size) => {
  for (let i = 0; i < 4; i++) {
    turtle.forward(size)
    turtle.right(Math.PI / 2)
  }
}
square(100)
```

If you'd rather use degrees, add `angleType: "degrees"` to the options, and use `right(90)`.

## Repeat it

The turtle ends where it began, so turn a little and go again:

```js
for (let i = 0; i < 12; i++) {
  square(100)
  turtle.right(Math.PI / 6)
}
```

## Next

- [Moving](/turtleman/guides/moving) lists every way to move, turn and use the pen.
- [Commands as text](/turtleman/guides/commands) covers drawing from strings.
- [Using the lines](/turtleman/guides/lines) covers other packages and pen plotters.
