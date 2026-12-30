/** Adds a labelled slider, and calls `onInput` with its value. */
const addSlider = (controls, text, { min, max, step, value }, onInput) => {
  const label = document.createElement("label")
  const input = document.createElement("input")
  Object.assign(input, { type: "range", min, max, step, value })
  input.addEventListener("input", () => onInput(input.valueAsNumber))
  label.append(text, input)
  controls.append(label)
}

/** Adds a labelled menu, and calls `onInput` with the option chosen. */
const addMenu = (controls, text, options, onInput) => {
  const label = document.createElement("label")
  const select = document.createElement("select")
  select.append(...options.map((option) => new Option(option)))
  select.addEventListener("input", () => onInput(select.value))
  label.append(text, select)
  controls.append(label)
}

/** Adds a labelled text box, and calls `onInput` with what's in it. */
const addText = (controls, text, value, onInput) => {
  const label = document.createElement("label")
  const input = document.createElement("input")
  Object.assign(input, { type: "text", value })
  input.addEventListener("input", () => onInput(input.value))
  label.append(text, input)
  controls.append(label)
}

export { addMenu, addSlider, addText }
