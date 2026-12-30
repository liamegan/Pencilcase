import { draw } from "@liamegan1/easel"
import { distance } from "@liamegan1/flowlines"
import { dots, page, rock, rockLayer } from "./pictures.js"

const edge = distance([rock])

// Shrunk to the range that the dots show.
export default (svg) => draw(svg, [dots((x, y) => edge(x, y) / 60 - 0.3), rockLayer], page)
