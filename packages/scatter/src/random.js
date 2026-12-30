import { checkNumber } from "@liamegan1/shared"

/**
 * Repeatable random numbers, from 0 up to 1. This is the mulberry32 generator.
 * @type {(seed: number) => () => number}
 */
const randomFrom = (seed) => {
  checkNumber("seed", seed, Number.isInteger, "a whole number")
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Goes over a box in squares, in random order, and picks a random spot in each.
 * @param {{x0: number, y0: number, x1: number, y1: number}} bounds
 * @param {number} size How wide the squares are.
 * @param {() => number} random
 * @param {(x: number, y: number) => void} visit
 */
const visitSpots = ({ x0, y0, x1, y1 }, size, random, visit) => {
  const cols = Math.ceil((x1 - x0) / size)
  const rows = Math.ceil((y1 - y0) / size)
  const order = Uint32Array.from({ length: cols * rows }, (_, i) => i)
  for (let left = order.length; left > 0; left--) {
    const i = Math.floor(random() * left)
    const cell = order[i]
    order[i] = order[left - 1]
    visit(x0 + ((cell % cols) + random()) * size, y0 + (Math.floor(cell / cols) + random()) * size)
  }
}

export { randomFrom, visitSpots }
