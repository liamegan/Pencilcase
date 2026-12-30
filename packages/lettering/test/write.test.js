import { fromPolygons, trace } from "contourist"
import { plan } from "@liamegan1/penup"
import { describe, expect, test } from "vitest"
import { write } from "../src/index.js"
import { relief } from "../src/relief.js"

const size = 10
const boundsOf = (lines) => {
  const all = lines.flatMap(({ points }) => points)
  const [xs, ys] = [0, 1].map((k) => all.map((p) => p[k]))
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
const textOf = ({ letters }) => letters.map(({ char }) => char).join("")
/** The furthest apart two sets of the same strokes are. */
const drift = (a, b) => {
  expect(a.map(({ points }) => points.length)).toEqual(b.map(({ points }) => points.length))
  return Math.max(0, ...a.flatMap(({ points }, i) => points.map(([x, y], j) => Math.hypot(x - b[i].points[j][0], y - b[i].points[j][1]))))
}

describe("letters", () => {
  test("sit on the baseline, the right way up", () => {
    const { y0, y1 } = boundsOf(write("H", { size, y: 50 }).lines)
    expect(y1).toBeCloseTo(50)
    expect(y0).toBeCloseTo(50 - 6.7, 0)
    // A g hangs below it.
    expect(boundsOf(write("g", { size }).lines).y1).toBeGreaterThan(1)
  })

  test("grow with the size", () => {
    const { x0, x1 } = boundsOf(write("H", { size: 10, flatness: 0.01 }).lines)
    const big = boundsOf(write("H", { size: 30, flatness: 0.03 }).lines)
    expect(big.x1 - big.x0).toBeCloseTo(3 * (x1 - x0))
  })

  test("cover Western and Central European languages", () => {
    const { lines } = write("Þórður æfði; Übergröße, “où ça?” … Łódź — Příliš žluťoučký kůň ığdır őű 50 €", { size })
    expect(lines.length).toBeGreaterThan(80)
  })

  test("however accents were typed", () => {
    expect(write("e\u0301", { size }).lines).toEqual(write("é", { size }).lines)
  })

  test("take kerning into account", () => {
    const [pair, apart] = [write("AV", { size }).width, write("A", { size }).width + write("V", { size }).width]
    expect(pair).toBeLessThan(apart - 0.3)
    expect(write("HH", { size }).width).toBeCloseTo(2 * write("H", { size }).width)
  })

  test("have smoother curves with a smaller flatness", () => {
    const count = (flatness) => write("S", { size, flatness }).lines[0].points.length
    expect(count(0.005)).toBeGreaterThan(count(0.05) * 2)
  })
})

describe("layout", () => {
  test("aligns each line of text", () => {
    const text = "HHH\nH"
    const middle = write(text, { size, x: 100, align: "center" })
    for (const lines of [middle.letters.slice(0, 3), middle.letters.slice(3)]) {
      const { x0, x1 } = boundsOf(lines.flatMap((letter) => letter.lines))
      expect((x0 + x1) / 2).toBeCloseTo(100)
    }
    const end = write(text, { size, x: 100, align: "end" })
    const last = (letters) => boundsOf(letters.flatMap((letter) => letter.lines)).x1
    expect(last(end.letters.slice(0, 3))).toBeCloseTo(last(end.letters.slice(3)))
    expect(last(end.letters)).toBeLessThan(100)
  })

  test("starts a new line at each break", () => {
    for (const text of ["H\nH\n\nH", "H\r\nH\r\n\r\nH"]) {
      const feet = write(text, { size, lineHeight: 2 }).letters.map(({ lines }) => boundsOf(lines).y1)
      expect(feet.map(Math.round)).toEqual([0, 20, 60])
    }
  })

  test("spaces letters out, but not after the last", () => {
    expect(write("HHH", { size, letterSpacing: 2 }).width).toBeCloseTo(write("HHH", { size }).width + 4)
  })

  test("wraps between words", () => {
    const text = "the sea the sea the open sea and nothing else but the sea"
    const maxWidth = 60
    const wrapped = write(text, { size, maxWidth })
    expect(wrapped.width).toBeLessThanOrEqual(maxWidth)
    expect(wrapped.width).toBeGreaterThan(maxWidth * 0.7)
    // No character goes missing, and no word is split.
    expect(textOf(wrapped)).toBe(text)
    const rows = Map.groupBy(
      wrapped.letters.filter(({ char }) => "thesaonuibl".includes(char)),
      ({ lines }) => Math.round(boundsOf(lines).y1 / 14)
    )
    expect(rows.size).toBeGreaterThanOrEqual(4)
    // The same as breaking it there by hand.
    expect(write("the sea the\nsea", { size }).width).toBeCloseTo(write("the sea the sea", { size, maxWidth: write("the sea the", { size }).width }).width)
  })

  test("keeps a word that's too long whole", () => {
    const { letters, width } = write("a incomprehensibly b", { size, maxWidth: 20 })
    expect(width).toBeCloseTo(write("incomprehensibly", { size }).width)
    const feet = [0, 2, letters.length - 1].map((i) => Math.round(boundsOf(letters[i].lines).y1))
    expect(feet).toEqual([0, 14, 28])
  })

  test("centres wrapped text without its spaces", () => {
    const { letters } = write("HH HH", { size, align: "center", maxWidth: 20 })
    const [first, second] = [letters.slice(0, 2), letters.slice(3)].map((row) => boundsOf(row.flatMap(({ lines }) => lines)))
    expect(first.x0).toBeCloseTo(second.x0)
    expect(first.x0).toBeCloseTo(-first.x1)
  })

  test("nothing to write is fine", () => {
    expect(write("", { size })).toEqual({ lines: [], width: 0, letters: [] })
    expect(write(" \n ", { size }).lines).toEqual([])
  })
})

describe("placing letters elsewhere", () => {
  test("on a straight line gives the same text back", () => {
    const { letters, lines } = write("AVATAR, Yes We Can", { size, y: 30, letterSpacing: 0.4 })
    let along = 0
    const placed = letters.flatMap(({ width, at }) => at({ x: (along += width) - width / 2, y: 30 }))
    expect(drift(placed, lines)).toBeLessThan(1e-9)
  })

  test("turns clockwise about the middle of the base", () => {
    const [letter] = write("H", { size }).letters
    const { x0, x1, y0, y1 } = boundsOf(letter.at({ x: 50, y: 50, angle: Math.PI / 2 }))
    expect((y0 + y1) / 2).toBeCloseTo(50)
    // Its top now points right.
    expect(x0).toBeCloseTo(50)
    expect(x1).toBeGreaterThan(56)
  })

  test("takes what Contourist's place() gives", () => {
    const circle = Array.from({ length: 180 }, (_, i) => [100 + 60 * Math.cos(i / 90 * Math.PI), 100 + 60 * Math.sin(i / 90 * Math.PI)])
    const [ring] = trace(fromPolygons([circle]), { width: 200, height: 200, spacing: 10 }).lines
    const { letters } = write("round and round ", { size: 6 })
    const spots = ring.reversed().place(letters.map(({ width }) => width), { repeat: true })
    const lines = spots.flatMap((spot) => letters[spot.index].at(spot))
    expect(spots.length).toBeGreaterThan(60)
    for (const { points } of lines) {
      for (const [x, y] of points) {
        const r = Math.hypot(x - 100, y - 100)
        // Outside the ring, but for tails.
        expect(r).toBeGreaterThan(57)
        expect(r).toBeLessThan(66)
      }
    }
  })
})

test("Penup joins and orders it", () => {
  const { lines } = write("Rings & Rivers", { size: 12, x: 20, y: 50 })
  const plot = plan([{ lines }], { width: 210, height: 297 })
  expect(plot.stats().lines).toBeLessThanOrEqual(lines.length)
  expect(plot.stats().penUp).toBeLessThan(plan([{ lines }], { width: 210, height: 297, order: false }).stats().penUp + 1)
})

describe("characters the font doesn't have", () => {
  test("are named in an error", () => {
    expect(() => write("漢 a 字 漢", { size })).toThrow('Relief SingleLine has no "漢", "字"')
  })

  test("leave a gap if you ask", () => {
    const { width, letters } = write("H🖊H", { size, missing: "skip" })
    expect(letters[1]).toMatchObject({ char: "🖊", lines: [] })
    expect(width).toBeCloseTo(2 * write("H", { size }).width + relief.missingWidth / 100)
  })
})

test("mistakes are explained", () => {
  expect(() => write(42, { size })).toThrow("text must be a string")
  expect(() => write("a")).toThrow("size must be a number above 0")
  expect(() => write("a", { size: 0 })).toThrow("size")
  expect(() => write("a", { size, align: "left" })).toThrow('align must be "start" or "center" or "end"')
  expect(() => write("a", { size, maxWidth: 0 })).toThrow("maxWidth")
  expect(() => write("a", { size, flatness: 0 })).toThrow("flatness")
  expect(() => write("a", { size, font: "Arial" })).toThrow("readFont")
  expect(() => write("a", { size, missing: "box" })).toThrow("missing")
  expect(() => write("a", { size, colour: "red" })).toThrow('no "colour"')
  expect(() => write("a", { size }).letters[0].at({ x: 5 })).toThrow("y must be a finite number")
})
