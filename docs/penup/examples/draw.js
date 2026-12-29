const pathOf = ({ points, closed }) => `M${points.map((point) => point.join(" ")).join("L")}${closed ? "Z" : ""}`

/** Draws lines, and dashes where the pen travels between them. */
const drawTravel = (svg, lines, home = [0, 0]) => {
  let pen = home
  let travel = ""
  for (const { points, closed } of lines) {
    travel += `M${pen.join(" ")}L${points[0].join(" ")}`
    pen = points[closed ? 0 : points.length - 1]
  }
  travel += `M${pen.join(" ")}L${home.join(" ")}`
  svg.innerHTML =
    `<path d="${lines.map(pathOf).join("")}" stroke="var(--line)" stroke-width="0.6" />` +
    `<path d="${travel}" stroke="var(--accent)" stroke-width="0.25" stroke-dasharray="1 1" />`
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

export { addCheckbox, drawTravel, pathOf }
