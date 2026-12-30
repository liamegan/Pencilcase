# turtleman

## 2.0.0

### Major Changes

- [#27](https://github.com/liamegan/Pencilcase/pull/27) [`729f9be`](https://github.com/liamegan/Pencilcase/commit/729f9be7d100c3b4c15f12c32959540fb50c7352) Thanks [@liamegan](https://github.com/liamegan)! - Turtleman now lives in Pencilcase. See [Upgrading to 2.0](https://liamegan.github.io/Pencilcase/turtleman/guides/upgrading).
  
  - **Breaking:** angles are in radians. Add `angleType: "degrees"` to keep existing drawings as they are.
  - **Breaking:** points are `[x, y]` rather than `{ x, y }`.
  - **Breaking:** `lines` replaces `lineGroups` and `commands`, and the file to load from a CDN is `dist/index.js`.
  - Add `lines`, `layers` and `toSVG()`, which work without a browser, a `lineCap` option, and TypeScript types.
  - Fix `home()`, which gave an error, `precision`, which wasn't in decimal places, and cropping, which could add lines that weren't drawn.
  - The element updates by itself, without calling `render()`.
