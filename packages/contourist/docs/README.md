# Contourist docs

The documentation site, built with [VitePress](https://vitepress.dev) and set up like the [wtc-gl docs](https://github.com/wethegit/wtc-gl/tree/master/packages/docs).

```sh
pnpm docs:dev      # from packages/contourist: API pages, then the dev server
pnpm docs:build    # fails on an undocumented export or a dead link
```

- Guides are Markdown pages in the section folders. The sidebar is in `.vitepress/config.mts`.
- `api/` is generated from the JSDoc in `src/` by TypeDoc and isn't committed. Put a type's description after its `@typedef` name, where TypeDoc looks for it.
- Live examples are modules in `examples/`. Each default export takes an SVG element to draw into and an element for controls. Show one with its source under it:

```md
<Example src="rings" label="Rings stepping inward from a blob" />

<<< @/examples/rings.js
```

Start each page with a title and a one-sentence lead marked `{.lead}`. Write plainly, in British English.
