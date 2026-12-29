/** @typedef {import("./index.js").PenRule} PenRule */

/**
 * Ready-made rules for `gaps.pen`, which say where the pen is down. They're also a
 * starting point for your own: each is a few lines in `src/pens.js`.
 */
const pens = {
  /**
   * Gaps that come and go along each line.
   * @type {PenRule}
   */
  drift: ({ along, size, gaps, wander }) => wander(along / size) > gaps,

  /**
   * Bursts of quick lifts, with long clean strokes in between.
   * @type {PenRule}
   */
  stutter: ({ along, size, gaps, wander }) => {
    const inBurst = wander(along / (size * 5)) < gaps
    return !inBurst || wander((along / size) * 2, 1) > 0.5
  },

  /**
   * Holes that spread across neighbouring lines, with frayed edges.
   * @type {PenRule}
   */
  patches: ({ x, y, along, size, gaps, wander, patch }) => {
    const worn = patch(x / (size * 3), y / (size * 3))
    return worn * 0.8 + wander(along / size) * 0.2 > gaps
  },

  /**
   * Lines that start well and break up towards their end.
   * @type {PenRule}
   */
  tired: ({ along, length, size, gaps, wander }) =>
    wander(along / size) > gaps * 2 * (along / length),
}

export { pens }
