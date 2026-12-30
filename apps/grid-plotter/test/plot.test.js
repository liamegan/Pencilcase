import { combine, gridParams } from "svgriddle"
import { describe, expect, it } from "vitest"
import { plotOf, timeInWords } from "../src/plot.js"
import { GRID_TYPES, shown } from "../src/types.js"

const page = { width: 100, height: 80, margin: 10 }
const combined = combine([{ type: "square", cellWidth: 20, cellHeight: 20, rotation: 0, x: 50, y: 40 }], page)
const all = { drawing: true, grid: true, vertices: true }

describe("plotOf", () => {
  it("makes a numbered layer for each choice", () => {
    const svg = plotOf(page, combined, [0, 1], all).toSVG()
    const labels = [...svg.matchAll(/inkscape:label="([^"]+)"/g)].map(([, label]) => label)
    expect(labels).toEqual(["1-Drawing", "2-Combined grid", "3-Vertices"])
    expect(svg).toContain('width="100mm" height="80mm"')
  })

  it("leaves out an empty drawing and unticked layers", () => {
    const names = (drawn, layers) => plotOf(page, combined, drawn, layers).layers.map(({ name }) => name)
    expect(names([], all)).toEqual(["Combined grid", "Vertices"])
    expect(names([0], { drawing: true, grid: false, vertices: false })).toEqual(["Drawing"])
  })

  it("draws an edge shared by two cells once", () => {
    const [a, b] = [combined.cellAt(40, 30), combined.cellAt(60, 30)]
    const only = { drawing: true, grid: false, vertices: false }
    const length = (ids) => plotOf(page, combined, ids, only).stats().penDown
    const shared = length([a.id]) + length([b.id]) - length([a.id, b.id])
    expect(shared).toBeCloseTo(20, 1)
  })

  it("marks each vertex with a cross", () => {
    const { penDown } = plotOf(page, combined, [], { ...all, grid: false }).stats()
    expect(penDown).toBeCloseTo(combined.vertices.length * 2, 0)
  })
})

describe("timeInWords", () => {
  it("rounds to minutes and hours", () => {
    expect([10, 60, 750, 3600, 7500].map(timeInWords)).toEqual([
      "under a minute",
      "about 1 minute",
      "about 13 minutes",
      "about 1 hour",
      "about 2 hours 5 minutes",
    ])
  })
})

describe("shown", () => {
  it("shows angles in degrees and leaves the rest alone", () => {
    const [width, , rotation] = GRID_TYPES.square.controls
    expect(shown(rotation)).toMatchObject({ control: { min: -180, max: 180, step: 0.5, unit: "°" } })
    expect(shown(rotation).scale * Math.PI).toBeCloseTo(180)
    expect(shown(width)).toEqual({ control: gridParams.square[0], scale: 1 })
  })
})
