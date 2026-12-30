# Upgrading to 2.0

Two things changed: rotation is now in radians, and the file to load from a CDN has moved. {.lead}

## Rotation is in radians

SVGriddle now matches the rest of Pencilcase, and its own [`arc`](/svgriddle/api/functions/arc). Multiply any rotation you set by `Math.PI / 180`:

```js
square({ rotation: 45 }) // 1.x
square({ rotation: Math.PI / 4 }) // 2.0
```

Degrees left in by mistake don't give an error, as they're still numbers. The grid just turns to the wrong angle.

Grids saved as JSON need converting too, once each:

```js
const upgrade = (grid) =>
  "rotation" in grid ? { ...grid, rotation: (grid.rotation * Math.PI) / 180 } : grid
```

Leave out any [custom grids](/svgriddle/grids/custom) whose own code still expects degrees.

In [`gridParams`](/svgriddle/api/variables/gridParams), rotation runs from -π to π, and its `unit` is `"rad"`.

## The CDN path moved

If you load SVGriddle by its path, change `src/index.js` to `dist/index.js`:

```html
"svgriddle": "https://cdn.jsdelivr.net/npm/svgriddle@2/dist/index.js"
```

Imports by name work as before.
