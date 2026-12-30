import { draw } from "@liamegan1/easel"
import { angles } from "@liamegan1/flowlines"
import { arrows, hills, page } from "./pictures.js"

export default (svg) => draw(svg, [arrows(angles((x, y) => hills(x, y) * Math.PI))], page)
