# Grid plotter

Overlay grids, draw in the cells they make, and export the result for a pen plotter. It's built with [SVGriddle](../../packages/svgriddle) and [Penup](../../packages/penup).

[Open it](https://liamegan.github.io/Pencilcase/grid-plotter/)

```sh
pnpm --filter grid-plotter dev    # from the repo root
pnpm --filter grid-plotter test
```

- **Save SVG** keeps the grids inside the file, so you can open and edit it again. Files saved by the first version, which kept rotation in degrees, still open.
- **Export for plotting** puts each layer you tick in its own pen layer, tidied and ordered by Penup.

`pnpm docs:build` builds it into the docs site, so both go live together.
