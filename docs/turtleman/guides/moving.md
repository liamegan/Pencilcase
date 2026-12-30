# Moving

Every way to move the turtle, turn it and use its pen. {.lead}

<Example src="turtleman/tree" label="A branching tree, with a slider for how far its branches spread" />

<<< @/turtleman/examples/tree.js

## Move

These draw a line if the pen is down:

| Method | Short | What it does |
| --- | --- | --- |
| `forward(distance)` | `fd`, `fw` | Moves the way it's facing. |
| `backward(distance)` | `bk` | Moves the other way, without turning. |
| `goto(x, y)` | `setxy` | Moves to a place. |
| `moveby(x, y)` | `mb` | Moves across and down from where it is. |
| `home()` | `hm` | Moves back to where it started. |

`jumpto(x, y)`, or `jump`, moves without drawing, whether the pen is up or down.

## Turn

| Method | Short | What it does |
| --- | --- | --- |
| `right(angle)` | `rt` | Turns clockwise. |
| `left(angle)` | `lt` | Turns anticlockwise. |
| `setheading(angle)` | `seth` | Faces a direction. 0 is right, and a quarter turn is down. |

Angles are in radians, unless you set `angleType` to `"degrees"`.

## Use the pen

`penup()` lifts it and `pendown()` lowers it, or `pu` and `pd` for short. Set `strokeColour` and `strokeWidth` at any time to change what's drawn next:

```js
turtle.strokeColour = "red"
turtle.strokeWidth = 4
```

## Come back to a place

`position` and `heading` tell you where the turtle is. Keep them, and you can return after a detour, as the tree does for each branch:

```js
const { position, heading } = turtle
// …draw something…
turtle.jumpto(...position)
turtle.setheading(heading)
```

## Start again

`reset()` clears the drawing and puts everything back as it was. Give it options to change them from then on. `clearDrawing()` clears the drawing, but leaves the turtle where it is.

## Off the page

Lines are cut off at the page's edge. Set `crop: false` to keep the rest.
