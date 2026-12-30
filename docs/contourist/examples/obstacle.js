import { createTracer, fromPolygons } from "contourist"

const page = { width: 160, height: 100 }
const bar = fromPolygons([[[20, 12], [140, 12], [140, 20], [20, 20]]])
const tracer = createTracer()

const circle = (x, y, r) =>
  Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })

export default (svg) => {
  svg.setAttribute("viewBox", `0 0 ${page.width} ${page.height}`)
  svg.style.touchAction = "none"
  svg.innerHTML = `<path stroke="var(--line)" stroke-width="0.4" />
    <circle r="13" fill="var(--accent)" cursor="grab" />`
  const [path, rock] = svg.children

  const draw = (x, y) => {
    const { lines } = tracer.trace(bar, {
      ...page,
      spacing: 3,
      resolution: 256,
      from: { facing: 0, spread: 0.35, stopAtWalls: false },
      obstacle: fromPolygons([circle(x, y, 14)]),
    })
    path.setAttribute("d", lines.map((line) => line.path()).join(""))
    rock.setAttribute("cx", x)
    rock.setAttribute("cy", y)
  }

  rock.addEventListener("pointerdown", (event) => rock.setPointerCapture(event.pointerId))
  rock.addEventListener("pointermove", (event) => {
    if (!rock.hasPointerCapture(event.pointerId)) return
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM().inverse()
    )
    draw(x, y)
  })
  draw(80, 52)
}
