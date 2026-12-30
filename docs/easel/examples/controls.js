/** Adds a labelled slider, and calls `onInput` with its value. */
const addSlider = (controls, text, { min, max, step, value }, onInput) => {
  const label = document.createElement("label")
  const input = document.createElement("input")
  Object.assign(input, { type: "range", min, max, step, value })
  input.addEventListener("input", () => onInput(input.valueAsNumber))
  label.append(text, input)
  controls.append(label)
}

export { addSlider }
