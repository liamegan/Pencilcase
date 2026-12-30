# Upgrading to 2.0

Angles are now in radians, and points are now `[x, y]`. Everything else you call to move and draw works as before. {.lead}

## Angles are in radians

To keep a drawing that uses degrees, add one option:

```js
new Turtleman({ angleType: "degrees" })
```

This covers command strings too. Degrees left in by mistake don't give an error, as they're still numbers. The turtle just turns the wrong way.

## Points are `[x, y]`

They match every other Pencilcase package. This affects `startPosition`, `offset`, `position`, `addLineGroup` and `endCapture`:

```js
new Turtleman({ startPosition: { x: 10, y: 20 } }) // 1.x
new Turtleman({ startPosition: [10, 20] }) // 2.0

const { x, y } = turtle.position // 1.x
const [x, y] = turtle.position // 2.0
```

## What's been replaced

| 1.x | 2.0 |
| --- | --- |
| `turtle.lineGroups`, `turtle.commands` | [`turtle.lines`](/turtleman/guides/lines) |
| `turtle.home`, as a position | `turtle.startPosition` |
| `turtle.offset = { x, y }` | `turtle.setOffset(x, y)` |
| `addDrawingCommand`, `drawLine` | `addLineGroup` |

If you load it from a CDN by its path, change `Turtleman.js` to `dist/index.js`.

An option it doesn't know now gives an error, as it's usually a typo.

## What's fixed

- `home()` moves the turtle home. In 1.x it gave an error.
- `precision` is the number of decimal places. In 1.x, 2 rounded down to the nearest 0.05.
- Lines that leave the page are cut off cleanly. In 1.x, some gained extra lines between the places where they crossed the edge.
- Going back to a colour without lifting the pen starts a new line. In 1.x it was joined to the last line of that colour.
- The element updates by itself, so you don't need to call `render()`.

Lines now have round ends and corners. To change the ends, set `lineCap` to `"butt"` or `"square"`.

## What's new

[`turtle.lines` and `turtle.layers`](/turtleman/guides/lines) work without a browser, and so does `toSVG()`. It also comes with TypeScript types.
