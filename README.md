# Pencilcase

A monorepo of drawing utilities, built with [Vite](https://vite.dev) and [pnpm](https://pnpm.io) workspaces.

| Package | What it does |
| --- | --- |
| [`contourist`](packages/contourist) | Turn any shape into contour lines, waves, spirals and hatching, then draw letters, shapes and other lines along them. |
| [`svgriddle`](packages/svgriddle) | Overlay grids and get every enclosed cell as SVG paths, with joined-up strokes for pen plotters. |

## Layout

- `packages/` holds libraries, which can be published to npm.
- `apps/` is for tools and demos that use them.

## Development

You need the Node version in `.nvmrc`, and pnpm.

```sh
pnpm install
pnpm check        # type-check and test every package
pnpm docs:build   # build every docs site
```

To run a script in one package, filter by its name:

```sh
pnpm --filter svgriddle docs:dev
```

To use one package from another, depend on it with `"svgriddle": "workspace:^"`.

## Releases

Run `pnpm changeset` in any PR that changes a published package, and commit the file it makes. Once that lands on `main`, a "chore: release packages" PR opens. Merging it publishes to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers), so there are no tokens to manage.

## Licence

MIT
