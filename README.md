# Pencilcase

A monorepo of drawing utilities, built with [Vite](https://vite.dev) and [pnpm](https://pnpm.io) workspaces.

| Package | What it does |
| --- | --- |
| [`contourist`](packages/contourist) | Turn any shape into contour lines, waves, spirals and hatching, then draw letters, shapes and other lines along them. |
| [`@liamegan1/cutout`](packages/cutout) | Cut lines to any shape, or fill it with hatching, as plain points for pen plotters and SVG. |
| [`@liamegan1/lettering`](packages/lettering) | Write text as single pen strokes, as plain points for pen plotters, laser cutters and SVG. |
| [`@liamegan1/penup`](packages/penup) | Get lines ready for a pen plotter: cut, clean, join and order them, estimate the time, and write an SVG with a layer for each pen. |
| [`svgriddle`](packages/svgriddle) | Overlay grids and get every enclosed cell as SVG paths, with joined-up strokes for pen plotters. |

## Layout

- `packages/` holds libraries, which can be published to npm.
- `apps/` is for tools and demos that use them.
- `docs/` is the [documentation site](https://liamegan.github.io/Pencilcase/), with a section for each package.

## Development

You need the Node version in `.nvmrc`, and pnpm.

```sh
pnpm install
pnpm check        # type-check and test every package
pnpm docs:dev     # the docs site
pnpm docs:build   # fails on undocumented exports and dead links
```

To run a script in one package, filter by its name:

```sh
pnpm --filter svgriddle test:browser
```

To use one package from another, depend on it with `"svgriddle": "workspace:^"`.

## Releases

Run `pnpm changeset` in any PR that changes a published package, and commit the file it makes. Once that lands on `main`, a "chore: release packages" PR opens. Merging it publishes to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers), so there are no tokens to manage.

## Licence

MIT, except for the font in `packages/lettering`, which is under the [SIL Open Font License](packages/lettering/OFL.txt).
