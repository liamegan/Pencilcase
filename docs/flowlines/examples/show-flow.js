import { draw } from "@liamegan1/easel"
import { around, curl, flow } from "@liamegan1/flowlines"
import { hills, outline, page, rock, rockLayer } from "./pictures.js"

const field = curl(around(hills, [rock], { reach: 20 }))
const lines = flow(field, { shape: [outline, rock], spacing: 2 })

export default (svg) => draw(svg, [{ lines, stroke: "var(--line)", strokeWidth: 0.35 }, rockLayer], page)
