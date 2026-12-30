import { CONFIG } from "./config.js"

const METADATA_ID = "grid-plotter"
// 2 keeps rotation in radians. Files from before had degrees, and no version.
const VERSION = 2

const escapeXml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const unescapeXml = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, "&")

const drawingStrokes = (combined, drawn) =>
  combined
    .strokes([...drawn].map((id) => combined.cells[id]))
    .map((d) => `<path d="${d}"/>`)
    .join("\n")

const layer = (label, body) =>
  `<g id="${label.toLowerCase().replace(/ /g, "-")}" inkscape:groupmode="layer" inkscape:label="${label}">\n${body}\n</g>`

const documentFor = ({ width, height }, body) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}" fill="none" stroke="#000" stroke-width="${CONFIG.plot.strokeWidth}" stroke-linecap="round" stroke-linejoin="round">
${body}
</svg>
`

/**
 * SVG that holds the editable document in its metadata, with the drawing visible.
 * @param {Object} doc
 * @param {Object|null} combined Null when the grids can't be combined; the drawing is then left out.
 * @param {Iterable<number>} drawn
 */
const projectSvg = (doc, combined, drawn) => {
  const meta = `<metadata id="${METADATA_ID}">${escapeXml(JSON.stringify({ version: VERSION, ...doc }))}</metadata>`
  const art = combined ? layer("Drawing", drawingStrokes(combined, drawn)) : ""
  return documentFor(doc.page, `${meta}\n${art}`)
}

/** Brings a document from an older file up to date. */
const upgrade = (raw) => {
  if (raw?.version >= VERSION || !Array.isArray(raw?.grids)) return raw
  const grids = raw.grids.map((grid) =>
    typeof grid?.rotation === "number"
      ? { ...grid, rotation: (grid.rotation * Math.PI) / 180 }
      : grid
  )
  return { ...raw, grids }
}

/**
 * Reads the raw document out of a project SVG. Nothing else in the file is used.
 * @param {string} text
 * @returns {unknown} Unvalidated: pass it to `normaliseDoc`.
 * @throws {Error} When the file isn't a project.
 */
const readProject = (text) => {
  const match = text.match(/<metadata\b[^>]*\bid="grid-plotter"[^>]*>([\s\S]*?)<\/metadata>/)
  if (!match) throw new Error("This SVG wasn't saved from this tool, so it has no grids to open.")
  try {
    return upgrade(JSON.parse(unescapeXml(match[1])))
  } catch {
    throw new Error("The grid data in this SVG is damaged.")
  }
}

export { projectSvg, readProject }
