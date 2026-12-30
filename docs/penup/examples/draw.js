import { draw } from "@liamegan1/easel"

/** Draws lines, and dashes where the pen travels between them. */
const drawTravel = (svg, lines, page, home = [0, 0]) => {
  const travel = []
  let pen = home
  for (const { points, closed } of lines) {
    travel.push([pen, points[0]])
    pen = points[closed ? 0 : points.length - 1]
  }
  travel.push([pen, home])
  draw(
    svg,
    [
      { lines, stroke: "var(--line)", strokeWidth: 0.6 },
      {
        lines: travel,
        stroke: "var(--accent)",
        strokeWidth: 0.25,
        attributes: { "stroke-dasharray": "1 1", "stroke-linecap": "butt" },
      },
    ],
    page
  )
}

/** Adds a labelled checkbox, ticked to start with. */
const addCheckbox = (controls, text, onInput) => {
  const label = document.createElement("label")
  const input = document.createElement("input")
  Object.assign(input, { type: "checkbox", checked: true })
  input.addEventListener("input", () => onInput(input.checked))
  label.append(input, text)
  controls.append(label)
}

export { addCheckbox, drawTravel }
