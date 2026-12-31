# Pencilcase

A monorepo of drawing utilities, built with [Vite](https://vite.dev) and [pnpm](https://pnpm.io) workspaces.

| Package | What it does |
| --- | --- |
| [`contourist`](packages/contourist) | Turn any shape into contour lines, waves, spirals and hatching, then draw letters, shapes and other lines along them. |
| [`@liamegan1/cutout`](packages/cutout) | Cut lines to any shape, fill it with hatching, or merge and inset shapes, as plain points for pen plotters and SVG. |
| [`@liamegan1/easel`](packages/easel) | Draw lines as SVG, straight into a page or as a file, from points or path data. |
| [`@liamegan1/flowlines`](packages/flowlines) | Fill a shape with evenly spaced lines that follow noise or any field, and bend round obstacles. |
| [`@liamegan1/lettering`](packages/lettering) | Write text as single pen strokes, as plain points for pen plotters, laser cutters and SVG. |
| [`@liamegan1/penup`](packages/penup) | Get lines ready for a pen plotter: cut, clean, join and order them, estimate the time, and write an SVG with a layer for each pen. |
| [`@liamegan1/scatter`](packages/scatter) | Fill a shape with evenly spread points, or with circles and motifs packed so they never overlap. |
| [`svgriddle`](packages/svgriddle) | Overlay grids and get every enclosed cell as SVG paths, with joined-up strokes for pen plotters. |
| [`turtleman`](packages/turtleman) | Draw with turtle graphics, like Logo, and get the lines as plain points or SVG. |

## Layout

- `packages/` holds libraries, which are published to npm. The exception is `packages/shared`.
- `packages/shared` holds code that several of them use. It's never published: each one is built with its own copy of what it needs.
- `scripts/` builds packages for npm, and checks the result.
- `apps/` holds tools built with them. [`grid-plotter`](apps/grid-plotter) goes live with the docs site.
- `docs/` is the [documentation site](https://liamegan.github.io/Pencilcase/), with a section for each package.
- `skills/pencilcase` teaches coding agents, such as Claude Code, to use the packages. Update it when a package's API changes.

## Development

You need the Node version in `.nvmrc`, and pnpm.

```sh
pnpm install
pnpm check        # type-check and test every package
pnpm docs:dev     # the docs site
pnpm docs:build   # fails on undocumented exports and dead links, and builds the apps into the site
```

To run a script in one package, filter by its name:

```sh
pnpm --filter svgriddle test:browser
```

Packages run straight from `src/` here, so there's nothing to build while you work. Publishing builds each one into a single file. To check that every package installs and loads as it would from npm:

```sh
pnpm check:published
```

To use one package from another, depend on it with `"svgriddle": "workspace:^"`.

## Releases

Run `pnpm changeset` in any PR that changes a published package, and commit the file it makes. If you change `packages/shared`, pick the packages that use the part you changed, as nothing else will release them. Once that lands on `main`, a "chore: release packages" PR opens. Merging it publishes to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers), so there are no tokens to manage.

## Licence

MIT, except for the font in `packages/lettering`, which is under the [SIL Open Font License](packages/lettering/OFL.txt).
