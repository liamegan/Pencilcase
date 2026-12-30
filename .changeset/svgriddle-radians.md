---
"svgriddle": major
---

Grid `rotation` is now in radians, like the rest of Pencilcase. Multiply your old values by `Math.PI / 180`, including any in saved grids. In `gridParams`, rotation's range is in radians too, and its `unit` is `"rad"`.

It's also published as a single file, `dist/index.js`, in place of the `src` folder. If you load it from a CDN by its path, change that. [Upgrading to 2.0](https://liamegan.github.io/Pencilcase/svgriddle/guides/upgrading) covers both.
