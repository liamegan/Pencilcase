import { CONFIG } from "./config.js"
import { model, setDrawn } from "./model.js"
import { doc, ui, colourOf, selectGrid, updateGrid } from "./state.js"

const SVG_NS = "http://www.w3.org/2000/svg"
const HANDLE = { radius: 6, target: 16 }

const svg = document.getElementById("canvas")

const node = (tag, className, parent = svg) => {
  const el = document.createElementNS(SVG_NS, tag)
  if (className) el.setAttribute("class", className)
  parent.append(el)
  return el
}

// Created back to front.
const paper = node("rect", "paper")
const combined = node("path", "combined")
const sources = node("g")
const drawn = node("path", "drawn")
const hover = node("path", "hover")
const vertices = node("path", "vertices")
const handles = node("g")

// The pointer action in progress: { grid, dx, dy } or { on, x, y }.
let drag = null
let hovered = -1

const pagePoint = (event) => {
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
    svg.getScreenCTM().inverse()
  )
  return [x, y]
}

const cellsPath = (ids) =>
  [...ids].map((id) => model.combined.cells[id].path()).join("")

const cellIdAt = (x, y) => model.combined?.cellAt(x, y)?.id ?? -1

const setHover = (id) => {
  if (id === hovered) return
  hovered = id
  hover.setAttribute("d", id < 0 ? "" : cellsPath([id]))
}

/** Matches the canvas to the page size and the window. */
const layout = () => {
  const { width, height } = doc.page
  const pad = CONFIG.view.padding
  svg.setAttribute("viewBox", `${-pad} ${-pad} ${width + pad * 2} ${height + pad * 2}`)
  paper.setAttribute("width", width)
  paper.setAttribute("height", height)
  const scale = svg.getScreenCTM()?.a
  if (!scale) return
  const px = 1 / scale
  svg.style.setProperty("--px", px)
  for (const circle of handles.querySelectorAll("circle"))
    circle.setAttribute("r", circle.dataset.radius * px)
}

const renderHandles = () => {
  handles.replaceChildren()
  if (ui.tool !== "edit") return
  // Selected last, so it's on top when centres coincide.
  const order = doc.grids
    .filter((g) => g.visible)
    .sort((a, b) => (a.id === ui.selectedId) - (b.id === ui.selectedId))
  for (const grid of order) {
    const g = node("g", `handle${grid.id === ui.selectedId ? " selected" : ""}`, handles)
    g.style.setProperty("--colour", colourOf(grid))
    g.dataset.id = grid.id
    g.setAttribute("transform", `translate(${grid.x} ${grid.y})`)
    for (const [name, radius] of [
      ["target", HANDLE.target],
      ["ring", HANDLE.radius],
    ])
      node("circle", name, g).dataset.radius = radius
  }
}

/** Redraws what comes straight from the document: page, source grids and handles. */
const renderSources = () => {
  sources.replaceChildren()
  if (ui.show.grids) {
    for (const grid of doc.grids) {
      const d = model.sources.get(grid.id)
      if (d === undefined) continue
      const path = node("path", `source${grid.id === ui.selectedId ? " selected" : ""}`, sources)
      path.style.setProperty("--colour", colourOf(grid))
      path.setAttribute("d", d)
      if (grid.id === ui.selectedId) sources.append(path)
    }
  }
  svg.classList.toggle("draw", ui.tool === "draw")
  renderHandles()
  layout()
}

const renderDrawn = () =>
  drawn.setAttribute("d", model.combined ? cellsPath(model.drawn) : "")

/** Redraws everything that depends on the combined grid. */
const renderCombined = () => {
  const { combined: grid } = model
  hovered = -1
  hover.setAttribute("d", "")
  combined.setAttribute("d", grid && ui.show.combined ? grid.path() : "")
  vertices.setAttribute(
    "d",
    grid && ui.show.vertices
      ? grid.vertices
          .map(({ x, y }) => `M${x.toFixed(3)} ${y.toFixed(3)}h0`)
          .join("")
      : ""
  )
  renderDrawn()
}

/** Fades the combined grid while it's waiting to be rebuilt. */
const setStale = (stale) => svg.classList.toggle("stale", stale)

const brushTo = (x, y) => {
  // Fast drags skip over cells between events, so walk the gap.
  const steps = Math.ceil(Math.hypot(x - drag.x, y - drag.y) / CONFIG.view.brushStep)
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const id = cellIdAt(drag.x + (x - drag.x) * t, drag.y + (y - drag.y) * t)
    setDrawn(id, drag.on)
  }
  drag.x = x
  drag.y = y
}

const startDrag = (event) => {
  if (event.button !== 0 || drag) return
  const [x, y] = pagePoint(event)
  if (ui.tool === "edit") {
    const id = Number(event.target.closest(".handle")?.dataset.id)
    const grid = doc.grids.find((g) => g.id === id)
    if (!grid) return
    drag = { grid, dx: grid.x - x, dy: grid.y - y }
    selectGrid(id)
  } else {
    const id = cellIdAt(x, y)
    if (id < 0) return
    drag = { on: !model.drawn.has(id), x, y }
    setDrawn(id, drag.on)
  }
  svg.setPointerCapture(event.pointerId)
}

const moveDrag = (event) => {
  const [x, y] = pagePoint(event)
  if (ui.tool === "draw") setHover(cellIdAt(x, y))
  if (!drag) return
  if (drag.grid) {
    const step = CONFIG.view.dragStep
    const snap = (v) => Number((Math.round(v / step) * step).toFixed(3))
    updateGrid(drag.grid, { x: snap(x + drag.dx), y: snap(y + drag.dy) })
  } else if (model.combined) brushTo(x, y)
}

const endDrag = () => {
  drag = null
}

/** Attaches pointer tools and keeps the canvas fitted to the window. */
const init = () => {
  svg.addEventListener("pointerdown", startDrag)
  svg.addEventListener("pointermove", moveDrag)
  svg.addEventListener("pointerup", endDrag)
  svg.addEventListener("pointercancel", endDrag)
  svg.addEventListener("pointerleave", () => setHover(-1))
  new ResizeObserver(layout).observe(svg)
}

export { init as initView, renderSources, renderCombined, renderDrawn, setStale }
