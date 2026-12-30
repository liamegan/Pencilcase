import { combine } from "svgriddle"
import { describe, expect, it } from "vitest"
import { normaliseDoc, starterDoc } from "../src/state.js"
import { projectSvg, readProject } from "../src/svg.js"

const file = (raw) => `<svg><metadata id="grid-plotter">${JSON.stringify(raw)}</metadata></svg>`
const page = { preset: "A5", width: 148, height: 210, margin: 10 }

describe("saving and opening", () => {
  it("opens what it saved", () => {
    const grids = [{ type: "square", rotation: Math.PI / 6, x: 70, y: 100 }, { type: "polar" }]
    const doc = normaliseDoc({ page, grids, marks: [[70, 100]] })
    const combined = combine(doc.grids, doc.page)
    const svg = projectSvg(doc, combined, [combined.cellAt(70, 100).id])
    expect(svg).toContain('<path d="M')

    const opened = normaliseDoc(readProject(svg))
    const withoutIds = (d) => ({ ...d, grids: d.grids.map(({ id, ...grid }) => grid) })
    expect(withoutIds(opened)).toEqual(withoutIds(doc))
  })

  it("saves without a drawing when the grids can't be combined", () => {
    const doc = normaliseDoc(starterDoc())
    expect(readProject(projectSvg(doc, null, [])).grids).toHaveLength(2)
  })

  it("converts degrees from files without a version", () => {
    const raw = { page, grids: [{ type: "square", rotation: 45 }, { type: "concentric" }], marks: [] }
    const { grids } = normaliseDoc(readProject(file(raw)))
    expect(grids[0].rotation).toBeCloseTo(Math.PI / 4)
    expect(grids[1]).not.toHaveProperty("rotation")
    expect(readProject(file({ version: 2, ...raw })).grids[0].rotation).toBe(45)
  })

  it("explains files it can't open", () => {
    expect(() => readProject("<svg></svg>")).toThrow("wasn't saved from this tool")
    expect(() => readProject('<metadata id="grid-plotter">{</metadata>')).toThrow("damaged")
  })

  it("corrects bad values", () => {
    const { page: fixed, grids, marks } = normaliseDoc({
      page: { width: "wide", height: 1e9 },
      grids: [{ type: "square", cellWidth: -5, rotation: 99 }, { type: "nope" }, null],
      marks: [[1, 2], ["a", 3], 4],
    })
    expect(fixed).toMatchObject({ width: 210, height: 1000 })
    expect(grids).toHaveLength(1)
    expect(grids[0]).toMatchObject({ cellWidth: 2, rotation: Math.PI })
    expect(marks).toEqual([[1, 2]])
    expect(normaliseDoc(null).grids).toEqual([])
  })
})
