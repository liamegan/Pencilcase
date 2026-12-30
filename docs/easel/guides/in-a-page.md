# In a page

`draw` replaces everything in the SVG, so call it whenever something changes. {.lead}

```js
const redraw = () => draw(svg, [{ lines: hatch(shape, options) }], page)

slider.addEventListener("input", () => {
  options.spacing = slider.valueAsNumber
  redraw()
})
redraw()
```

## Use your page's colours

`stroke` and `fill` take any CSS colour, including variables, so a drawing can follow a light or dark theme:

```js
{ lines, stroke: "var(--ink)" }
```

`currentColor` uses the colour of the text around the SVG.

## Find a layer

A layer's `name` is in its group's `data-name`:

```js
svg.querySelector('[data-name="cells"]')
```

Redrawing makes new elements, so look it up again afterwards.

## Listen for clicks

Listen on the SVG itself, as that stays when you redraw. Give each line something to tell it apart:

```js
draw(svg, [{ lines: cells.map((cell) => cell.path()), fill: "white", attributes: (_, i) => ({ "data-cell": i }) }], page)

svg.addEventListener("click", (event) => {
  const cell = cells[event.target.dataset.cell]
  if (cell) console.log(cell.area)
})
```

With SVGriddle, [`cellAt`](/svgriddle/guides/interactive-apps) does this without needing a path for each cell.

## Redraw only part

Pass a `<g>` to draw inside it and leave the rest alone. That's worth doing when one part changes often and another is slow to draw:

```js
draw(svg.querySelector("#cursor"), [{ lines: [cross] }], page)
```

The page is only used for the default line width here. The `viewBox` stays as it is.

## Make it accessible

A `title` tells screen readers what the drawing is. Browsers also show it as a tooltip, so if you don't want that, put `role="img"` and an `aria-label` on the `<svg>` instead.
