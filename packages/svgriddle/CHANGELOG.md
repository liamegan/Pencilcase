# svgriddle

## 2.1.0

### Minor Changes

- [#33](https://github.com/liamegan/Pencilcase/pull/33) [`d11a32b`](https://github.com/liamegan/Pencilcase/commit/d11a32bc8115052934d0cbeaec8cd97e1802be0f) Thanks [@liamegan](https://github.com/liamegan)! - - Add `grid.edges`. Each edge has its `ends`, `length`, `midpoint`, `cells()` and the `grid` it came from, and `strokes()` and `strokeLines()` can take edges as well as cells.
  - Add `grid.snap()`, `grid.cellsIn()` and `grid.cellsAlong()`, for snapping, box selection and brushes.
  - Add `vertex.cells()`, `vertex.neighbours()`, `cell.vertices()` and `centroid`.
  - Add `{ frame: false }` to `strokes()` and `strokeLines()`, which leaves out the border round the page.

- [#32](https://github.com/liamegan/Pencilcase/pull/32) [`d996a28`](https://github.com/liamegan/Pencilcase/commit/d996a28bf0f15356f60aedae2983c46b7a9e5ef8) Thanks [@liamegan](https://github.com/liamegan)! - Add `grid.merge()`, which joins cells into one shape without the lines between them, and `inscribedCircle()`, the largest circle that fits in a cell or a merged shape.

## 2.0.0

### Major Changes

- [#18](https://github.com/liamegan/Pencilcase/pull/18) [`4e52024`](https://github.com/liamegan/Pencilcase/commit/4e52024f29d5d05ab5610e0b92f4004adde73aed) Thanks [@liamegan](https://github.com/liamegan)! - Grid `rotation` is now in radians, like the rest of Pencilcase. Multiply your old values by `Math.PI / 180`, including any in saved grids. In `gridParams`, rotation's range is in radians too, and its `unit` is `"rad"`.
  
  It's also published as a single file, `dist/index.js`, in place of the `src` folder. If you load it from a CDN by its path, change that. [Upgrading to 2.0](https://liamegan.github.io/Pencilcase/svgriddle/guides/upgrading) covers both.

## 1.1.0

### Minor Changes

- [#6](https://github.com/liamegan/Pencilcase/pull/6) [`1d21e72`](https://github.com/liamegan/Pencilcase/commit/1d21e720c24da3312b117089dbe92f28cae8549d) Thanks [@liamegan](https://github.com/liamegan)! - Add `grid.strokeLines(cells?, flatness?)`, which returns the same strokes as `strokes()` as lists of points instead of path strings.

## 1.0.1

### Patch Changes

- [`1bd5ffd`](https://github.com/liamegan/Pencilcase/commit/1bd5ffd987bf90d57121424476c993f6efe5ab8e) Thanks [@liamegan](https://github.com/liamegan)! - SVGriddle now lives in the [Pencilcase](https://github.com/liamegan/Pencilcase) monorepo, and its docs have [moved too](https://liamegan.github.io/Pencilcase/svgriddle/). The library itself hasn't changed.

## 1.0.0

### Major Changes

- First release. Combine square, triangular, hexagonal, concentric, polar and custom grids, and get every enclosed cell as SVG paths, with joined-up strokes for pen plotters.
