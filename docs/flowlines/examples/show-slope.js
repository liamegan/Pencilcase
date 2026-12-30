import { draw } from "@liamegan1/easel"
import { slope } from "@liamegan1/flowlines"
import { arrows, hills, page } from "./pictures.js"

export default (svg) => draw(svg, [arrows(slope(hills))], page)
