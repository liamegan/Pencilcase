import { CONFIG } from "./config.js"
import { GRID_TYPES } from "./types.js"

/** The saved document. Everything else is worked out from it. */
const doc = { page: null, grids: [], marks: [] }

/** Interface state, not saved. */
const ui = {
  selectedId: null,
  tool: "edit",
  show: { grids: true, combined: true, vertices: true },
  layers: { drawing: true, grid: false, vertices: false },
}

const listeners = new Set()
let nextId = 1

/** @param {(kind: string) => void} fn */
const subscribe = (fn) => listeners.add(fn)

/**
 * Announces a change.
 * @param {"document"|"structure"|"selection"|"geometry"|"marks"|"ui"} kind `document`: all of it was replaced.
 *   `structure`: grids added, removed, shown or hidden. `geometry`: a grid or page value changed.
 */
const notify = (kind) => listeners.forEach((fn) => fn(kind))

const clamp = (v, min, max) => Math.min(Math.max(v, min), max)
const number = (v, fallback, min, max) =>
  typeof v === "number" && Number.isFinite(v) ? clamp(v, min, max) : fallback

const maxMargin = ({ width, height }) =>
  Math.max(0, (Math.min(width, height) - CONFIG.page.minInner) / 2)

/** Controls for a grid's centre; the centre may sit up to a page away. */
const positionControls = ({ width, height }) => [
  { key: "x", label: "Centre X", min: -width, max: width * 2, step: 0.5, unit: "mm" },
  { key: "y", label: "Centre Y", min: -height, max: height * 2, step: 0.5, unit: "mm" },
]

const normalisePage = (raw = {}) => {
  const { presets, min, max, margin } = CONFIG.page
  const [w, h] = presets[CONFIG.page.default]
  const page = {
    preset: Object.hasOwn(presets, raw?.preset) ? raw.preset : "Custom",
    width: number(raw?.width, w, min, max),
    height: number(raw?.height, h, min, max),
  }
  page.margin = number(raw?.margin, Math.min(margin, maxMargin(page)), 0, maxMargin(page))
  return page
}

const normaliseGrid = (raw, page) => {
  if (!raw || !Object.hasOwn(GRID_TYPES, raw.type)) return null
  const { controls } = GRID_TYPES[raw.type]
  const grid = { id: nextId++, type: raw.type, visible: raw.visible !== false }
  const centre = { x: page.width / 2, y: page.height / 2 }
  for (const { key, min, max, step, default: fallback } of [...positionControls(page), ...controls]) {
    const v = number(raw[key], centre[key] ?? fallback, min, max)
    grid[key] = step === 1 ? Math.round(v) : v
  }
  return grid
}

/**
 * Turns untrusted data into a valid document: unknown grids are dropped, and
 * missing or out-of-range numbers are corrected.
 */
const normaliseDoc = (raw) => {
  const page = normalisePage(raw?.page)
  const list = (v) => (Array.isArray(v) ? v : [])
  return {
    page,
    grids: list(raw?.grids)
      .map((g) => normaliseGrid(g, page))
      .filter(Boolean),
    marks: list(raw?.marks)
      .filter((m) => Array.isArray(m) && Number.isFinite(m[0]) && Number.isFinite(m[1]))
      .map(([x, y]) => [x, y]),
  }
}

const starterDoc = () => {
  const [width, height] = CONFIG.page.presets[CONFIG.page.default]
  return {
    page: { preset: CONFIG.page.default, width, height },
    grids: [{ type: "square" }, { type: "polar" }],
  }
}

/** Replaces the whole document. */
const loadDoc = (raw) => {
  Object.assign(doc, normaliseDoc(raw))
  ui.selectedId = doc.grids.at(-1)?.id ?? null
  notify("document")
}

const selectedGrid = () => doc.grids.find((g) => g.id === ui.selectedId)

const selectGrid = (id) => {
  if (ui.selectedId === id) return
  ui.selectedId = id
  notify("selection")
}

/** Adds and selects a grid. `raw` needs a type; other values default. */
const addGrid = (raw) => {
  const grid = normaliseGrid(raw, doc.page)
  doc.grids.push(grid)
  ui.selectedId = grid.id
  notify("structure")
}

const removeGrid = (id) => {
  const i = doc.grids.findIndex((g) => g.id === id)
  if (i < 0) return
  doc.grids.splice(i, 1)
  if (ui.selectedId === id) ui.selectedId = (doc.grids[i] ?? doc.grids.at(-1))?.id ?? null
  notify("structure")
}

/** Merges values into a grid, clamped to its control ranges. */
const updateGrid = (grid, values) => {
  Object.assign(grid, normaliseGrid({ ...grid, ...values }, doc.page), { id: grid.id })
  notify("geometry")
}

const toggleGrid = (grid) => {
  grid.visible = !grid.visible
  notify("structure")
}

/** Merges values into the page. Grids and drawing keep their positions. */
const updatePage = (values) => {
  doc.page = normalisePage({ ...doc.page, ...values })
  notify("geometry")
}

/** Colour a grid keeps for as long as it exists. */
const colourOf = ({ id }) => CONFIG.gridColours[(id - 1) % CONFIG.gridColours.length]

export {
  doc,
  ui,
  subscribe,
  notify,
  normaliseDoc,
  starterDoc,
  loadDoc,
  selectedGrid,
  selectGrid,
  addGrid,
  removeGrid,
  updateGrid,
  toggleGrid,
  updatePage,
  positionControls,
  maxMargin,
  colourOf,
}
