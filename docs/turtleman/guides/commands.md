# Commands as text

Draw from a string, so that drawings can be typed in, saved or shared. {.lead}

Try changing the commands:

<Example src="turtleman/typed" label="A triangle drawn from commands that you can edit" />

<<< @/turtleman/examples/typed.js

[`drawCommands`](/turtleman/api/classes/Turtleman#drawcommands) clears the drawing, puts the turtle back where it started, then runs each line of the text. To run a single command without clearing anything, use `processCommand`.

## Choose the unit first

Angles in commands follow `angleType`, which is radians unless you change it. Most Logo programs use degrees:

```js
const turtle = new Turtleman({ angleType: "degrees" })
turtle.drawCommands("forward 100\nright 90\nforward 100")
```

## The commands

| Command | Short |
| --- | --- |
| `forward 100` | `fd`, `fw` |
| `backward 100` | `bk` |
| `goto 20 30` | `setxy` |
| `moveby 5 -5` | `mb` |
| `jumpto 20 30` | `jump` |
| `home` | `hm` |
| `right 90` | `rt` |
| `left 90` | `lt` |
| `setheading 180` | `seth` |
| `penup` | `pu` |
| `pendown` | `pd` |
| `setcolour red` | `setcolor`, `colour`, `color`, `sc` |
| `setwidth 3` | `width`, `sw` |

Capitals don't matter. A command it doesn't know, or can't run, is skipped with a warning in the console. There are no loops or variables, so use JavaScript for those.
