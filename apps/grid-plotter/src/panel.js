import { CONFIG } from "./config.js"
import { GRID_TYPES, shown } from "./types.js"
import { plotOf, timeInWords } from "./plot.js"
import { projectSvg, readProject } from "./svg.js"
import { model, clearDrawing } from "./model.js"
import {
  doc,
  ui,
  notify,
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
} from "./state.js"

const panel = document.getElementById("panel")
const toolbar = document.getElementById("toolbar")
const status = document.getElementById("status")

const sections = {}
// Refreshes field values in place, so a slider keeps focus while it's dragged.
let syncers = { page: [], grid: [] }
let message = ""

const h = (tag, props = {}, ...children) => {
  const el = document.createElement(tag)
  const { data = {}, aria = {}, ...rest } = props
  Object.assign(el, rest)
  for (const [k, v] of Object.entries(data)) el.dataset[k] = v
  for (const [k, v] of Object.entries(aria)) el.setAttribute(`aria-${k}`, v)
  el.append(...children)
  return el
}

const button = (label, onclick, props = {}) =>
  h("button", { type: "button", onclick, ...props }, label)

const checkbox = (label, target, key) =>
  h(
    "label",
    { className: "check" },
    h("input", {
      type: "checkbox",
      checked: target[key],
      onchange: (e) => {
        target[key] = e.target.checked
        notify("ui")
      },
    }),
    label
  )

/**
 * A labelled number field, with a slider unless `slider` is false.
 * @param {() => {min: number, max: number}} [limits] For ranges that change with the page size.
 * @returns {{el: HTMLElement, sync: () => void}}
 */
const control = ({ key, label, min, max, step, unit, slider = true }, get, set, limits) => {
  const id = `field-${key}`
  const field = h("input", { type: "number", id, min, max, step: "any" })
  const range = h("input", { type: "range", min, max, step, aria: { label } })
  const sync = () => {
    const value = Math.round(get() * 1000) / 1000
    if (limits) {
      const { min, max } = limits()
      Object.assign(field, { min, max })
      Object.assign(range, { min, max })
    }
    if (document.activeElement !== field) field.value = value
    range.value = value
  }
  range.oninput = () => set(range.valueAsNumber)
  // Committed on change, so half-typed numbers aren't clamped mid-edit.
  field.onchange = () => {
    if (Number.isFinite(field.valueAsNumber)) set(field.valueAsNumber)
    field.value = Math.round(get() * 1000) / 1000
  }
  sync()
  const parts = [h("label", { htmlFor: id }, label), field, h("span", { className: "unit" }, unit)]
  if (slider) parts.push(range)
  return { el: h("div", { className: "control" }, ...parts), sync }
}

const say = (text) => {
  message = text
  renderStatus()
}

const download = (name, text) => {
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }))
  const link = h("a", { href: url, download: name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const save = () => download("grid-project.svg", projectSvg(doc, model.combined, model.drawn))

const exportPlot = () => {
  if (!model.combined) return
  const { drawing, grid, vertices } = ui.layers
  if (!grid && !vertices && !(drawing && model.drawn.size))
    return say("Nothing to export yet. Draw some cells, or include another layer.")
  const plot = plotOf(doc.page, model.combined, model.drawn, ui.layers)
  download("grid-plot.svg", plot.toSVG({ title: "Grid plot" }))
  const { lines, seconds } = plot.stats()
  const strokes = `${lines.toLocaleString()} ${lines === 1 ? "line" : "lines"}`
  say(`Exported ${strokes}. Plotting should take ${timeInWords(seconds)}.`)
}

const open = async (event) => {
  const [file] = event.target.files
  // Cleared so choosing the same file again still fires a change.
  const text = await file?.text()
  event.target.value = ""
  if (text === undefined) return
  try {
    loadDoc(readProject(text))
    say(`Opened ${file.name}.`)
  } catch (error) {
    say(error.message)
  }
}

const copyGrid = (grid) => {
  const offset = CONFIG.view.copyOffset
  addGrid({ ...grid, x: grid.x + offset, y: grid.y + offset })
}

const renderGrids = () => {
  const items = doc.grids.map((grid, i) => {
    const { label } = GRID_TYPES[grid.type]
    const name = `${i + 1}. ${label}`
    const selected = grid.id === ui.selectedId
    const li = h(
      "li",
      { className: `${selected ? "selected" : ""} ${grid.visible ? "" : "hidden"}` },
      button(name, () => selectGrid(grid.id), {
        className: "name",
        data: { focus: `select-${grid.id}` },
        aria: { current: selected },
      }),
      button(grid.visible ? "Hide" : "Show", () => toggleGrid(grid), {
        className: "small",
        data: { focus: `toggle-${grid.id}` },
        aria: { label: `${grid.visible ? "Hide" : "Show"} ${name}` },
      }),
      button("Copy", () => copyGrid(grid), {
        className: "small",
        data: { focus: `copy-${grid.id}` },
        aria: { label: `Copy ${name}` },
      }),
      button("Delete", () => removeGrid(grid.id), {
        className: "small",
        aria: { label: `Delete ${name}` },
      })
    )
    li.style.setProperty("--colour", colourOf(grid))
    return li
  })
  const adders = Object.entries(GRID_TYPES).map(([type, { label }]) =>
    button(`Add ${label.toLowerCase()}`, () => addGrid({ type }), { data: { focus: `add-${type}` } })
  )
  sections.grids.replaceChildren(
    h("h2", {}, "Grids"),
    h("ul", { className: "grids" }, ...items),
    h("div", { className: "buttons" }, ...adders)
  )
}

const renderSelected = () => {
  const grid = selectedGrid()
  sections.selected.hidden = !grid
  syncers.grid = []
  if (!grid) return
  const { label, controls } = GRID_TYPES[grid.type]
  const fields = [...controls, ...positionControls(doc.page)].map((c) => {
    const { control: view, scale } = shown(c)
    return control(
      view,
      () => grid[c.key] * scale,
      (v) => updateGrid(grid, { [c.key]: v / scale }),
      () => positionControls(doc.page).find((p) => p.key === c.key) ?? view
    )
  })
  syncers.grid = fields.map((f) => f.sync)
  sections.selected.replaceChildren(
    h("h2", {}, `${label} grid`),
    ...fields.map((f) => f.el),
    h("p", { className: "hint" }, "Drag the round handle on the page to move it.")
  )
}

const renderPage = () => {
  const { presets, min, max } = CONFIG.page
  const select = h(
    "select",
    {
      aria: { label: "Page size" },
      onchange: () => {
        const size = presets[select.value]
        if (!size) return updatePage({ preset: "Custom" })
        const landscape = doc.page.width > doc.page.height
        const [width, height] = landscape ? [size[1], size[0]] : size
        updatePage({ preset: select.value, width, height })
      },
    },
    ...[...Object.keys(presets), "Custom"].map((name) => h("option", { value: name }, name))
  )
  const rotate = button("Rotate page", () =>
    updatePage({ width: doc.page.height, height: doc.page.width })
  )
  const size = (key, label) =>
    control(
      { key, label, min, max, step: 1, unit: "mm", slider: false },
      () => doc.page[key],
      (v) => v !== doc.page[key] && updatePage({ preset: "Custom", [key]: v })
    )
  const margin = control(
    { key: "margin", label: "Margin", min: 0, max: 0, step: 1, unit: "mm" },
    () => doc.page.margin,
    (v) => updatePage({ margin: v }),
    () => ({ min: 0, max: Math.floor(maxMargin(doc.page)) })
  )
  const fields = [size("width", "Width"), size("height", "Height"), margin]
  const syncPreset = () => {
    select.value = doc.page.preset
  }
  syncPreset()
  syncers.page = [syncPreset, ...fields.map((f) => f.sync)]
  sections.page.replaceChildren(
    h("h2", {}, "Page"),
    h("div", { className: "row" }, select, rotate),
    ...fields.map((f) => f.el)
  )
}

const renderFile = () => {
  const picker = h("input", { type: "file", accept: ".svg,image/svg+xml", hidden: true, onchange: open })
  sections.file.replaceChildren(
    h("h2", {}, "Project"),
    h(
      "div",
      { className: "buttons" },
      button("Save SVG", save),
      button("Open SVG", () => picker.click()),
      picker
    ),
    h("p", { className: "hint" }, "Saved projects keep their grids editable."),
    h(
      "fieldset",
      {},
      h("legend", {}, "Layers to plot"),
      checkbox("Drawing", ui.layers, "drawing"),
      checkbox("Combined grid", ui.layers, "grid"),
      checkbox("Vertices, as crosses", ui.layers, "vertices")
    ),
    button("Export for plotting", exportPlot)
  )
}

const renderToolbar = () => {
  const tool = (name, label) =>
    button(
      label,
      () => {
        ui.tool = name
        notify("ui")
      },
      { data: { focus: `tool-${name}` }, aria: { pressed: ui.tool === name } }
    )
  keepFocus(() =>
    toolbar.replaceChildren(
      h("div", { className: "buttons" }, tool("edit", "Edit grids"), tool("draw", "Draw cells")),
      h(
        "div",
        { className: "checks" },
        checkbox("Source grids", ui.show, "grids"),
        checkbox("Combined grid", ui.show, "combined"),
        checkbox("Vertices", ui.show, "vertices")
      ),
      button("Clear drawing", clearDrawing, { data: { focus: "clear" } })
    )
  )
}

// Rebuilding a section would otherwise drop keyboard focus back to the page.
const keepFocus = (render) => {
  const active = document.activeElement
  const { focus } = active?.dataset ?? {}
  const label = active?.closest?.("#toolbar .check")?.textContent
  const { id } = active ?? {}
  render()
  if (focus) document.querySelector(`[data-focus="${focus}"]`)?.focus()
  else if (label)
    [...toolbar.querySelectorAll(".check")]
      .find((el) => el.textContent === label)
      ?.querySelector("input")
      .focus()
  else if (id?.startsWith("field-")) document.getElementById(id)?.focus()
}

/** Shows an error, a one-off message, or the current counts. */
const renderStatus = () => {
  status.classList.toggle("error", !!model.error)
  if (model.error || message) {
    status.textContent = model.error || message
    return
  }
  if (!model.combined) return
  const count = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`
  const corners = model.combined.vertices.length
  const vertices = `${corners.toLocaleString()} ${corners === 1 ? "vertex" : "vertices"}`
  status.textContent = `${vertices}, ${count(model.combined.cells.length, "cell")}, ${model.drawn.size.toLocaleString()} drawn`
}

/** Updates the controls after a change of the given kind. */
const render = (kind) => {
  message = ""
  if (kind === "geometry") [...syncers.page, ...syncers.grid].forEach((sync) => sync())
  if (kind === "document") renderPage()
  if (["document", "structure", "selection"].includes(kind))
    keepFocus(() => {
      renderGrids()
      renderSelected()
    })
  if (kind === "ui") renderToolbar()
}

/** Builds the panel and toolbar. */
const init = () => {
  for (const name of ["grids", "selected", "page", "file"]) {
    sections[name] = h("section")
    panel.append(sections[name])
  }
  renderFile()
  renderToolbar()
}

export { init as initPanel, render as renderPanel, renderStatus }
