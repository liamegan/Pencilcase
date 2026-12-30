---
"contourist": minor
---

**Breaking:** every angle is now in radians rather than degrees, to match JavaScript's own `Math` functions. That covers the options `from.facing`, `from.spread`, `hatch.angle`, `twist` and `maxTurn`, and the `angle` of a point on a line.

To update, multiply the degrees you pass by `Math.PI / 180`. If you put `angle` into SVG's `rotate()` yourself, multiply it by `180 / Math.PI`. The `transform` that `place()` gives you is unchanged.
