# contourist

## 0.3.0

### Minor Changes

- [#17](https://github.com/liamegan/Pencilcase/pull/17) [`90c7650`](https://github.com/liamegan/Pencilcase/commit/90c76505315970045a7b530d095e9077503db90d) Thanks [@liamegan](https://github.com/liamegan)! - Published as a single file, `dist/index.js`, in place of the `src` folder. Imports by name work as before. If you load it from a CDN by its path, change `src/index.js` to `dist/index.js`.

## 0.2.0

### Minor Changes

- [#13](https://github.com/liamegan/Pencilcase/pull/13) [`8072d6a`](https://github.com/liamegan/Pencilcase/commit/8072d6a00b963e6d3a2b91c351b6a1e0bec23bd9) Thanks [@liamegan](https://github.com/liamegan)! - **Breaking:** every angle is now in radians rather than degrees, to match JavaScript's own `Math` functions. That covers the options `from.facing`, `from.spread`, `hatch.angle`, `twist` and `maxTurn`, and the `angle` of a point on a line.
  
  To update, multiply the degrees you pass by `Math.PI / 180`. If you put `angle` into SVG's `rotate()` yourself, multiply it by `180 / Math.PI`. The `transform` that `place()` gives you is unchanged.

## 0.1.1

### Patch Changes

- [#10](https://github.com/liamegan/Pencilcase/pull/10) [`02c36b3`](https://github.com/liamegan/Pencilcase/commit/02c36b3b5cc5692836239b0c607afb4439a14e5e) Thanks [@liamegan](https://github.com/liamegan)! - Fix "Maximum call stack size exceeded" when hatching is very dense.

## 0.1.0

### Minor Changes

- [#1](https://github.com/liamegan/Pencilcase/pull/1) [`836f948`](https://github.com/liamegan/Pencilcase/commit/836f9489416c4a2460e814170801ec46843742cc) Thanks [@liamegan](https://github.com/liamegan)! - First release. Turn any shape into contour rings, waves, spirals, hatching and skeletons, with noise, wobble and gaps you can script. Every line has positions, normals and helpers for placing letters, bending artwork and running other lines along it.
