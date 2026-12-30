import { afterEach, describe, expect, it, vi } from "vitest"
import { hatch } from "@liamegan1/cutout"
import { toSVG } from "@liamegan1/easel"
import { plan } from "@liamegan1/penup"
import { Turtleman } from "turtleman"

const close = (actual, expected) => {
  expect(actual).toHaveLength(expected.length)
  actual.forEach((point, i) => point.forEach((v, j) => expect(v).toBeCloseTo(expected[i][j])))
}
const quarter = Math.PI / 2

describe("moving", () => {
  it("draws a square as one closed line", () => {
    const turtle = new Turtleman({ width: 200, height: 200 })
    for (let i = 0; i < 4; i++) {
      turtle.forward(50)
      turtle.right(quarter)
    }
    expect(turtle.lines).toHaveLength(1)
    const [{ points, closed, strokeColour, strokeWidth }] = turtle.lines
    close(points, [[100, 100], [150, 100], [150, 150], [100, 150]])
    expect({ closed, strokeColour, strokeWidth }).toEqual({ closed: true, strokeColour: "black", strokeWidth: 2 })
    expect(turtle.heading).toBeCloseTo(0)
  })

  it("moves in every way", () => {
    const turtle = new Turtleman({ width: 100, height: 100, startPosition: [10, 10] })
    turtle.fd(10)
    turtle.fw(10)
    turtle.bk(5)
    turtle.goto(20, 30)
    turtle.setxy(40, 30)
    turtle.moveby(5, 6)
    turtle.mb(1, 1)
    turtle.home()
    close(turtle.lines[0].points, [[10, 10], [20, 10], [30, 10], [25, 10], [20, 30], [40, 30], [45, 36], [46, 37]])
    expect(turtle.lines[0].closed).toBe(true)
    expect(turtle.position).toEqual([10, 10])
  })

  it("starts a new line when the pen lifts, or it jumps", () => {
    const turtle = new Turtleman()
    turtle.fd(10)
    turtle.pu()
    turtle.fd(10)
    turtle.pd()
    turtle.fd(10)
    turtle.jump(50, 50)
    turtle.fd(10)
    turtle.position = [90, 90]
    turtle.fd(10)
    expect(turtle.lines.map(({ points }) => points[0])).toEqual([[250, 250], [270, 250], [50, 50], [90, 90]])
    expect(turtle.penDown).toBe(true)
  })

  it("keeps pens apart, even when one is used again", () => {
    const turtle = new Turtleman()
    for (const colour of ["red", "blue", "red"]) {
      turtle.strokeColour = colour
      turtle.fd(10)
    }
    expect(turtle.lines.map(({ strokeColour }) => strokeColour)).toEqual(["red", "blue", "red"])
    close(turtle.lines[2].points, [[270, 250], [280, 250]])
  })

  it("moves drawing by the offset, but not the turtle", () => {
    const turtle = new Turtleman({ startPosition: [0, 0], offset: [5, 5] })
    turtle.fd(10)
    turtle.setOffset(0, 20)
    turtle.fd(10)
    expect(turtle.lines.map(({ points }) => points)).toEqual([[[5, 5], [15, 5]], [[10, 20], [20, 20]]])
    expect(turtle.position).toEqual([20, 0])
  })
})

describe("angles", () => {
  it("uses radians, or degrees if asked", () => {
    const radians = new Turtleman()
    radians.lt(quarter)
    expect(radians.heading).toBeCloseTo(3 * quarter)
    const degrees = new Turtleman({ angleType: "degrees", heading: 45 })
    degrees.rt(45)
    expect(degrees.heading).toBe(90)
    expect(degrees.radians).toBeCloseTo(quarter)
    degrees.seth(-90)
    expect(degrees.heading).toBe(270)
  })

  it("faces the same way when the unit changes", () => {
    const turtle = new Turtleman({ heading: quarter })
    turtle.angleType = "degrees"
    expect(turtle.heading).toBeCloseTo(90)
  })
})

describe("the page", () => {
  const cross = (crop) => {
    const turtle = new Turtleman({ width: 100, height: 100, startPosition: [-20, 50], crop })
    turtle.fd(140)
    turtle.bk(60)
    return turtle.lines.map(({ points }) => points)
  }
  it("cuts lines at the edge, unless crop is off", () => {
    expect(cross(true).flat().every(([x]) => x > -0.001 && x < 100.001)).toBe(true)
    expect(cross(true)).toHaveLength(2)
    expect(cross(false)).toEqual([[[-20, 50], [120, 50], [60, 50]]])
  })

  it("resets, and remembers new options", () => {
    const turtle = new Turtleman({ strokeColour: "red" })
    turtle.fd(10)
    turtle.strokeColour = "blue"
    turtle.reset({ width: 100, height: 60 })
    expect(turtle.lines).toEqual([])
    expect(turtle.position).toEqual([50, 30])
    expect(turtle.strokeColour).toBe("red")
    turtle.reset()
    expect(turtle.width).toBe(100)
  })

  it("clears without moving the turtle", () => {
    const turtle = new Turtleman()
    turtle.fd(10)
    turtle.clearDrawing()
    turtle.fd(10)
    expect(turtle.lines.map(({ points }) => points)).toEqual([[[260, 250], [270, 250]]])
  })
})

describe("SVG", () => {
  it("makes a file without a browser", () => {
    const turtle = new Turtleman({ width: 90, height: 60, startPosition: [1, 2], strokeColour: '"<a' })
    turtle.fd(10 / 3)
    expect(turtle.toSVG()).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60" viewBox="0 0 90 60"><path d="M1 2L4.33 2" fill="none" stroke="&quot;&lt;a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>\n'
    )
  })

  it("can draw each segment by itself", () => {
    const turtle = new Turtleman({ mode: "discrete" })
    for (let i = 0; i < 3; i++) {
      turtle.fd(10)
      turtle.rt((Math.PI * 2) / 3)
    }
    expect(turtle.toSVG().match(/<line /g)).toHaveLength(3)
  })
})

describe("command strings", () => {
  afterEach(() => vi.restoreAllMocks())

  it("runs every command by both names", () => {
    const run = (text) => {
      const turtle = new Turtleman({ angleType: "degrees" })
      turtle.drawCommands(text)
      return turtle.lines
    }
    const long = `
      SetColour url(#Fade)
      setwidth 3
      forward 100
      right 90
      backward 20
      left 45
      penup
      goto 10 20
      pendown
      setheading 30
      moveby 5 5
      jumpto 50 60
      home`
    const short = "sc url(#Fade)\nsw 3\nfd 100\nrt 90\nbk 20\nlt 45\npu\nsetxy 10 20\npd\nseth 30\nmb 5 5\njump 50 60\nhm"
    expect(run(long)).toEqual(run(short))
    expect(run(long)).toHaveLength(3)
    expect(run(long)[0]).toMatchObject({ strokeColour: "url(#Fade)", strokeWidth: 3 })
  })

  it("warns about what it can't run, and carries on", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const turtle = new Turtleman()
    turtle.drawCommands("dance\nforward far\nconstructor\nforward 10")
    expect(warn).toHaveBeenCalledTimes(3)
    expect(turtle.lines).toHaveLength(1)
  })
})

describe("with other packages", () => {
  const drawing = () => {
    const turtle = new Turtleman({ width: 100, height: 100, startPosition: [20, 20] })
    for (let i = 0; i < 4; i++) {
      turtle.fd(60)
      turtle.rt(quarter)
    }
    turtle.strokeColour = "red"
    turtle.fd(30)
    turtle.strokeWidth = 1
    turtle.fd(30)
    return turtle
  }

  it("sorts lines by pen for Easel and Penup", () => {
    const { layers } = drawing()
    expect(layers.map(({ name }) => name)).toEqual(["black", "red 2", "red 1"])
    const page = { width: 100, height: 100 }
    expect(toSVG(layers, page)).toContain('stroke="red"')
    expect(plan(layers, page).layers.map(({ lines }) => lines.length)).toEqual([1, 1, 1])
  })

  it("draws lines from elsewhere", () => {
    const turtle = drawing()
    const lines = hatch([turtle.lines[0]], { spacing: 5 })
    turtle.clearDrawing()
    turtle.addLineGroups(lines)
    turtle.addLineGroup({ points: [[0, 0], [9, 0], [9, 9]], closed: true, strokeColour: "blue" })
    expect(turtle.lines).toHaveLength(lines.length + 1)
    expect(turtle.lines.at(-1)).toMatchObject({ closed: true, strokeColour: "blue", strokeWidth: 1 })
    turtle.fd(5)
    expect(turtle.lines).toHaveLength(lines.length + 2)
  })

  it("never shares its own points", () => {
    const turtle = drawing()
    turtle.lines[0].points[0][0] = 999
    turtle.position[0] = 999
    expect(turtle.lines[0].points[0][0]).toBe(20)
    expect(turtle.position[0]).not.toBe(999)
  })
})

describe("capturing", () => {
  it("collects points without drawing them", () => {
    const turtle = new Turtleman({ startPosition: [0, 0] })
    turtle.startCapture()
    expect(turtle.capturing).toBe(true)
    turtle.fd(10)
    turtle.fd(10)
    expect(turtle.endCapture()).toEqual([[0, 0], [10, 0], [20, 0]])
    expect(turtle.capturing).toBe(false)
    expect(turtle.lines).toEqual([])
  })
})

describe("in a page", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("updates its element once the current code finishes", async () => {
    const make = () => ({
      style: {},
      classList: { add: vi.fn() },
      setAttribute: vi.fn(),
      addEventListener: vi.fn(),
      append: vi.fn(),
    })
    vi.stubGlobal("document", { createElement: make, createElementNS: make })
    const turtle = new Turtleman()
    const { svg } = turtle
    expect(turtle.element).toBe(turtle.element)
    turtle.fd(10)
    turtle.fd(10)
    expect(svg.innerHTML).toBe("")
    await Promise.resolve()
    expect(svg.innerHTML).toContain("M250 250L260 250L270 250")
    turtle.fd(10)
    turtle.render()
    expect(svg.innerHTML).toContain("L280 250")
  })
})

describe("mistakes", () => {
  it("explains what's wrong", () => {
    const turtle = new Turtleman()
    expect(() => new Turtleman({ colour: "red" })).toThrow('options has no "colour"')
    expect(() => new Turtleman({ startPosition: { x: 1, y: 2 } })).toThrow("startPosition must be a point, as [x, y]")
    expect(() => new Turtleman({ angleType: "turns" })).toThrow('angleType must be "radians" or "degrees"')
    expect(() => new Turtleman({ width: 0 })).toThrow("width must be a number above 0")
    expect(() => turtle.fd("10")).toThrow("distance must be a finite number")
    expect(() => turtle.bk(NaN)).toThrow("distance must be a finite number")
    expect(() => turtle.goto(1)).toThrow("y must be a finite number")
    expect(() => turtle.rt()).toThrow("angle must be a finite number")
    expect(() => turtle.setPenDown(1)).toThrow("isDown must be true or false")
    expect(() => turtle.addLineGroup({ points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] })).toThrow("isn't [x, y]")
  })
})
