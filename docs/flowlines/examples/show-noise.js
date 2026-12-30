import { draw } from "@liamegan1/easel"
import { dots, hills, page } from "./pictures.js"

export default (svg) => draw(svg, [dots(hills)], page)
