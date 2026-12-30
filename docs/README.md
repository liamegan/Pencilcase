# Pencilcase docs

One documentation site for every package, built with [VitePress](https://vitepress.dev) and styled like the [wtc-gl docs](https://github.com/wethegit/wtc-gl/tree/master/packages/docs).

```sh
pnpm docs:dev      # from the repo root: API pages, then the dev server
pnpm docs:build    # fails on an undocumented export or a dead link, then adds the apps
```

- Each package has a folder of Markdown pages. Its sidebar is in `.vitepress/packages.mts`.
- Links and imports start from this folder, so they include the package: `/svgriddle/grids/custom`.
- `<package>/api/` is generated from the JSDoc in the package's `src/` by TypeDoc and isn't committed. Put a type's description after its `@typedef` name, where TypeDoc looks for it.
- Live examples are modules in `<package>/examples/`, and run against the packages' source, so they show unreleased changes. Each default export takes an SVG element to draw into and an element for controls. Show one with its source under it:

```md
<Example src="svgriddle/first-grid" label="A square grid with a polar grid over it" />

<<< @/svgriddle/examples/first-grid.js
```

Start each page with a title and a one-sentence lead marked `{.lead}`. Write plainly, in British English.

## Add a package

1. Make a folder here with the package's name, holding an `index.md` and a `typedoc.json` like the others.
2. Add the package to `.vitepress/packages.mts`.
3. In `package.json`, add it to `devDependencies` as `workspace:^`, and add an `api:<package>` script.
4. Introduce it on the overview page, `index.md`.
