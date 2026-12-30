import { gridParams } from "svgriddle"

const DEGREES = 180 / Math.PI

/** Every grid type the tool offers: its name and the controls that edit it. */
const GRID_TYPES = {
  square: { label: "Square", controls: gridParams.square },
  triangular: { label: "Triangular", controls: gridParams.triangular },
  hexagonal: { label: "Hexagonal", controls: gridParams.hexagonal },
  concentric: { label: "Concentric", controls: gridParams.concentric },
  polar: { label: "Polar", controls: gridParams.polar },
}

/**
 * How to show a control. Grids keep angles in radians, but people think in degrees.
 * @returns {{control: Object, scale: number}} Multiply a value by `scale` to show it.
 */
const shown = (control) => {
  if (control.unit !== "rad") return { control, scale: 1 }
  const [min, max, step] = [control.min, control.max, control.step].map(
    (v) => Math.round(v * DEGREES * 1000) / 1000
  )
  return { control: { ...control, min, max, step, unit: "°" }, scale: DEGREES }
}

export { GRID_TYPES, shown }
