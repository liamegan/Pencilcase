/** Tunable settings. All lengths are millimetres unless noted. */
const CONFIG = {
  storageKey: "grid-plotter",
  rebuild: { slowMs: 40, settleMs: 160 },
  autosaveMs: 300,
  page: {
    default: "A4",
    margin: 15,
    min: 20,
    max: 1000,
    // Smallest printable width or height the margins may leave.
    minInner: 10,
    presets: {
      A3: [297, 420],
      A4: [210, 297],
      A5: [148, 210],
      Letter: [215.9, 279.4],
    },
  },
  view: { padding: 8, dragStep: 0.1, brushStep: 1, copyOffset: 5 },
  plot: { strokeWidth: 0.3, crossSize: 1 },
  gridColours: ["#2b5fd9", "#d8442f", "#16805a", "#a86a00", "#8a3fc0", "#0b7f94"],
}

export { CONFIG }
