import { CONFIG } from "./config.js"
import { projectSvg, readProject } from "./svg.js"
import { model, buildSources, combine } from "./model.js"
import { doc, subscribe, loadDoc, starterDoc } from "./state.js"
import { initView, renderSources, renderCombined, renderDrawn, setStale } from "./view.js"
import { initPanel, renderPanel, renderStatus } from "./panel.js"

let frameId = 0
let settleTimer = 0
let saveTimer = 0
const dirty = { sources: false, combined: false, marks: false }

const store = () => {
  try {
    localStorage.setItem(CONFIG.storageKey, projectSvg(doc, model.combined, model.drawn))
  } catch {
    // Storage is blocked or full; saving to a file still works.
  }
}

const restore = () => {
  try {
    return readProject(localStorage.getItem(CONFIG.storageKey) ?? "")
  } catch {
    return starterDoc()
  }
}

const queueSave = () => {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(store, CONFIG.autosaveMs)
}

const rebuild = () => {
  clearTimeout(settleTimer)
  settleTimer = 0
  combine()
  setStale(false)
  renderCombined()
  renderStatus()
  queueSave()
}

const flush = () => {
  frameId = 0
  if (dirty.sources) {
    buildSources()
    renderSources()
    if (model.buildMs > CONFIG.rebuild.slowMs) {
      setStale(true)
      clearTimeout(settleTimer)
      settleTimer = setTimeout(rebuild, CONFIG.rebuild.settleMs)
    } else rebuild()
  } else if (dirty.combined) {
    renderSources()
    if (!settleTimer) renderCombined()
    renderStatus()
  } else if (dirty.marks) {
    renderDrawn()
    renderStatus()
    queueSave()
  }
  dirty.sources = dirty.combined = dirty.marks = false
}

const onChange = (kind) => {
  renderPanel(kind)
  if (kind === "ui" || kind === "selection") dirty.combined = true
  else if (kind === "marks") dirty.marks = true
  else dirty.sources = true
  // The old combined grid says nothing about a new document, so don't wait to rebuild.
  if (kind === "document") model.buildMs = 0
  frameId ||= requestAnimationFrame(flush)
}

initPanel()
initView()
subscribe(onChange)
loadDoc(restore())
