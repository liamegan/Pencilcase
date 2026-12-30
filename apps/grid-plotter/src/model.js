import { combine as combineGrids, gridPath, TooDenseError } from "svgriddle"
import { doc, notify } from "./state.js"

const TOO_DENSE = "These grids are too fine to combine. Increase the spacing or hide a grid."

/** What the document currently works out to. Never saved, never edited directly. */
const model = {
  // Grid id → its path data, for visible grids.
  sources: new Map(),
  combined: null,
  // Cell index holding each mark, parallel to doc.marks; -1 when off the page.
  owners: [],
  drawn: new Set(),
  error: "",
  buildMs: 0,
}

const syncDrawn = () => {
  model.drawn = new Set(model.owners.filter((id) => id >= 0))
}

/** Rebuilds the source grids only, which is always quick. */
const buildSources = () => {
  model.error = ""
  model.sources.clear()
  try {
    for (const grid of doc.grids)
      if (grid.visible) model.sources.set(grid.id, gridPath(grid, doc.page))
  } catch (error) {
    if (!(error instanceof TooDenseError)) throw error
    model.error = TOO_DENSE
  }
}

/** Combines the source grids, then finds which cell each mark now falls in. */
const combine = () => {
  const start = performance.now()
  model.combined = null
  if (!model.error) {
    try {
      const visible = doc.grids.filter((grid) => grid.visible)
      model.combined = combineGrids(visible, doc.page)
    } catch (error) {
      if (!(error instanceof TooDenseError)) throw error
      model.error = TOO_DENSE
    }
  }
  model.owners = doc.marks.map(([x, y]) => model.combined?.cellAt(x, y)?.id ?? -1)
  syncDrawn()
  model.buildMs = performance.now() - start
}

/** Draws or erases a cell. */
const setDrawn = (id, on) => {
  if (id < 0 || model.drawn.has(id) === on) return
  if (on) {
    doc.marks.push([...model.combined.cells[id].point])
    model.owners.push(id)
  } else {
    doc.marks = doc.marks.filter((_, i) => model.owners[i] !== id)
    model.owners = model.owners.filter((owner) => owner !== id)
  }
  syncDrawn()
  notify("marks")
}

/** Removes every mark, including any that are off the page. */
const clearDrawing = () => {
  doc.marks = []
  model.owners = []
  syncDrawn()
  notify("marks")
}

export { model, buildSources, combine, setDrawn, clearDrawing }
