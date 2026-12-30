# @liamegan1/penup

## 0.2.0

### Minor Changes

- [#17](https://github.com/liamegan/Pencilcase/pull/17) [`90c7650`](https://github.com/liamegan/Pencilcase/commit/90c76505315970045a7b530d095e9077503db90d) Thanks [@liamegan](https://github.com/liamegan)! - Published as a single file, `dist/index.js`, in place of the `src` folder. Imports by name work as before. If you load it from a CDN by its path, change `src/index.js` to `dist/index.js`.

## 0.1.0

### Minor Changes

- [#7](https://github.com/liamegan/Pencilcase/pull/7) [`e5c9b70`](https://github.com/liamegan/Pencilcase/commit/e5c9b70ed533b18c931c9c3be8ec9d53b4df38ab) Thanks [@liamegan](https://github.com/liamegan)! - The first release. Get lines from any package ready for a pen plotter: `plan()` cuts them to the page, simplifies them, removes ink drawn twice, joins and orders them, then writes an SVG with a layer for each pen and estimates the time. Each step is also there on its own.
