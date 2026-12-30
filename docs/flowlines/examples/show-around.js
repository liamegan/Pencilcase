import { draw } from "@liamegan1/easel"
import { around } from "@liamegan1/flowlines"
import { dots, hills, inRock, page, rock, rockLayer } from "./pictures.js"

export default (svg) => draw(svg, [dots(around(hills, [rock], { reach: 20 }), inRock), rockLayer], page)
