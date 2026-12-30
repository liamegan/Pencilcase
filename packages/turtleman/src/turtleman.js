import {
  attributesOf,
  checkChoice,
  checkFlag,
  checkNumber,
  checkPoint,
  checkPositive,
  checkText,
  checkWhole,
  cutToPage,
  fill,
  pathOf,
  readLine,
} from "@liamegan1/shared"
import { runCommand } from "./commands.js"

/**
 * @typedef {import("./index.js").AngleType} AngleType
 * @typedef {import("./index.js").Layer} Layer
 * @typedef {import("./index.js").Line} Line
 * @typedef {import("./index.js").LineGroup} LineGroup
 * @typedef {import("./index.js").Point} Point
 * @typedef {import("./index.js").TurtlemanOptions} TurtlemanOptions
 */

const SVG_NS = "http://www.w3.org/2000/svg"
const TAU = Math.PI * 2

// Turning and moving adds up rounding errors, so a line that's back within this of where it
// started counts as closed.
const CLOSE = 1e-6

const DEFAULTS = {
  width: 500,
  height: 500,
  heading: 0,
  penDown: true,
  strokeColour: "black",
  strokeWidth: 2,
  angleType: /** @type {AngleType} */ ("radians"),
  filename: "turtleman_drawing",
  precision: 2,
  mode: /** @type {"contiguous" | "discrete"} */ ("contiguous"),
  crop: true,
  offset: /** @type {Point} */ ([0, 0]),
  lineCap: /** @type {"round" | "butt" | "square"} */ ("round"),
}

/** @type {(a: readonly number[], b: readonly number[]) => boolean} */
const isAt = (a, b) => Math.abs(a[0] - b[0]) < CLOSE && Math.abs(a[1] - b[1]) < CLOSE

/** A turtle that draws lines as it moves about a page, like Logo's. */
class Turtleman {
  /** The page's width. */
  width = DEFAULTS.width
  /** The page's height. */
  height = DEFAULTS.height
  /** Whether the turtle draws as it moves. */
  penDown = DEFAULTS.penDown
  /** The pen's colour, for whatever is drawn next. */
  strokeColour = DEFAULTS.strokeColour
  /** The pen's width, for whatever is drawn next. */
  strokeWidth = DEFAULTS.strokeWidth
  /** The name for downloads, without `.svg`. */
  filename = DEFAULTS.filename
  /** Decimal places to keep in the SVG. */
  precision = DEFAULTS.precision
  /** Whether the SVG has a path for each line, or an element for each segment. */
  mode = DEFAULTS.mode
  /** Whether to cut lines off at the edge of the page. */
  crop = DEFAULTS.crop
  /** How lines end in the SVG. */
  lineCap = DEFAULTS.lineCap

  /** @type {TurtlemanOptions} */
  #options
  /** @type {[number, number]} */
  #start = [0, 0]
  /** @type {[number, number]} */
  #position = [0, 0]
  /** @type {[number, number]} */
  #offset = [0, 0]
  /** In the current unit, so that whole numbers of degrees stay whole. */
  #heading = 0
  #angleType = DEFAULTS.angleType
  /** @type {Line[]} As drawn, before closing or cutting any. */
  #drawn = []
  /** Whether the last line can still be added to. */
  #open = false
  /** @type {Array<[number, number]> | null} */
  #captured = null
  /** @type {{wrapper: HTMLElement, svg: SVGSVGElement} | null} */
  #dom = null
  #queued = false

  /**
   * @param {TurtlemanOptions} [options]
   * @throws {RangeError} A `RangeError` when a number is out of range.
   * @throws {TypeError} A `TypeError` when an option isn't known, or is the wrong kind of thing.
   */
  constructor(options = {}) {
    this.#options = {}
    this.reset(options)
  }

  // Where the turtle is

  /** Where the turtle is. @returns {[number, number]} */
  get position() {
    return [...this.#position]
  }

  /** Moves the turtle without drawing. */
  set position(value) {
    this.#position = checkPoint("position", value)
  }

  /** Where the turtle started, and where {@link home} goes. @returns {[number, number]} */
  get startPosition() {
    return [...this.#start]
  }

  /** How far drawing is moved from the turtle. Change it with {@link setOffset}. @returns {[number, number]} */
  get offset() {
    return [...this.#offset]
  }

  /** Which way the turtle faces, from 0 up to a whole turn. 0 is right, and larger angles turn clockwise. */
  get heading() {
    return this.#heading
  }

  /** Turns the turtle to face a direction. */
  set heading(value) {
    const turn = this.#angleType === "radians" ? TAU : 360
    this.#heading = ((checkNumber("heading", value) % turn) + turn) % turn
  }

  /** Which way the turtle faces, always in radians. */
  get radians() {
    return this.#angleType === "radians" ? this.#heading : (this.#heading * Math.PI) / 180
  }

  /** Turns the turtle to face a direction, given in radians. */
  set radians(value) {
    this.heading = this.#angleType === "radians" ? value : (value * 180) / Math.PI
  }

  /** The unit for angles. @returns {AngleType} */
  get angleType() {
    return this.#angleType
  }

  /** Changes the unit, without turning the turtle. */
  set angleType(value) {
    checkChoice("angleType", value, ["radians", "degrees"])
    const { radians } = this
    this.#angleType = value
    this.radians = radians
  }

  // What it has drawn

  /**
   * Everything drawn so far, as points. A new line starts whenever the pen lifts or
   * changes. Lines are cut to the page unless `crop` is off.
   * @returns {Line[]}
   */
  get lines() {
    return this.#drawn.flatMap(({ points, strokeColour, strokeWidth }) => {
      const closed = points.length > 3 && isAt(points[0], points[points.length - 1])
      const line = { points: closed ? points.slice(0, -1) : points, closed }
      const pieces = this.crop ? cutToPage([line], this.width, this.height, 0) : [line]
      return pieces.map((piece) => ({
        points: piece.points.map(([x, y]) => /** @type {[number, number]} */ ([x, y])),
        closed: piece.closed,
        strokeColour,
        strokeWidth,
      }))
    })
  }

  /**
   * The same lines sorted by pen, in the order each pen was first used. Easel and Penup
   * take these as they are.
   * @returns {Layer[]}
   */
  get layers() {
    /** @type {Map<string, Layer>} */
    const layers = new Map()
    for (const line of this.lines) {
      const { strokeColour: stroke, strokeWidth } = line
      const key = `${strokeWidth} ${stroke}`
      const layer = layers.get(key)
      if (layer) layer.lines.push(line)
      else layers.set(key, { name: stroke, stroke, strokeWidth, lines: [line] })
    }
    const found = [...layers.values()]
    const shared = found.filter(({ stroke }) => found.filter((other) => other.stroke === stroke).length > 1)
    for (const layer of shared) layer.name = `${layer.stroke} ${layer.strokeWidth}`
    return found
  }

  /**
   * The drawing as a whole SVG file.
   * @returns {string}
   */
  toSVG() {
    const { width, height } = this
    const root = attributesOf({ xmlns: SVG_NS, width, height, viewBox: `0 0 ${width} ${height}` })
    return `<svg${root}>${this.#markup()}</svg>\n`
  }

  #markup() {
    const pen = (/** @type {Line} */ { strokeColour, strokeWidth }) =>
      attributesOf({
        fill: "none",
        stroke: strokeColour,
        "stroke-width": strokeWidth,
        "stroke-linecap": this.lineCap,
        "stroke-linejoin": "round",
      })
    if (this.mode !== "discrete")
      return this.lines.map((line) => `<path d="${pathOf(line, this.precision)}"${pen(line)}/>`).join("")
    const n = (/** @type {number} */ v) => Number(v.toFixed(this.precision)) + 0
    return this.lines
      .flatMap((line) => {
        const { points, closed } = line
        const ends = closed ? [...points.slice(1), points[0]] : points.slice(1)
        return ends.map(([x2, y2], i) => {
          const [x1, y1] = points[i]
          return `<line${attributesOf({ x1: n(x1), y1: n(y1), x2: n(x2), y2: n(y2) })}${pen(line)}/>`
        })
      })
      .join("")
  }

  // Starting again

  /**
   * Clears the drawing and puts the turtle back where it started.
   * @param {TurtlemanOptions} [options] Any to change, from now on.
   */
  reset(options = {}) {
    const settings = fill("options", options, { ...DEFAULTS, ...this.#options }, ["startPosition"])
    const { width, height, startPosition = [width / 2, height / 2] } = settings
    checkPositive("width", width)
    checkPositive("height", height)
    checkFlag("penDown", settings.penDown)
    checkText("strokeColour", settings.strokeColour)
    checkPositive("strokeWidth", settings.strokeWidth)
    checkText("filename", settings.filename)
    checkWhole("precision", settings.precision, 0)
    checkChoice("mode", settings.mode, ["contiguous", "discrete"])
    checkFlag("crop", settings.crop)
    checkChoice("lineCap", settings.lineCap, ["round", "butt", "square"])
    checkChoice("angleType", settings.angleType, ["radians", "degrees"])
    const start = checkPoint("startPosition", startPosition)
    const offset = checkPoint("offset", settings.offset)
    checkNumber("heading", settings.heading)

    this.#options = settings
    this.width = width
    this.height = height
    this.penDown = settings.penDown
    this.strokeColour = settings.strokeColour
    this.strokeWidth = settings.strokeWidth
    this.filename = settings.filename
    this.precision = settings.precision
    this.mode = settings.mode
    this.crop = settings.crop
    this.lineCap = settings.lineCap
    this.#angleType = settings.angleType
    this.heading = settings.heading
    this.#start = start
    this.#position = [...start]
    this.#offset = offset
    this.#captured = null
    this.clearDrawing()
  }

  /** Clears the drawing, and leaves the turtle where it is. */
  clearDrawing() {
    this.#drawn = []
    this.#open = false
    this.#changed()
  }

  // Moving

  /** Moves forward. @param {number} distance */
  forward(distance) {
    checkNumber("distance", distance)
    const [x, y] = this.#position
    this.#moveTo([x + distance * Math.cos(this.radians), y + distance * Math.sin(this.radians)])
  }

  /** Short for {@link forward}. @param {number} distance */
  fd(distance) {
    this.forward(distance)
  }

  /** Short for {@link forward}. @param {number} distance */
  fw(distance) {
    this.forward(distance)
  }

  /** Moves backward, without turning. @param {number} distance */
  backward(distance) {
    this.forward(-checkNumber("distance", distance))
  }

  /** Short for {@link backward}. @param {number} distance */
  bk(distance) {
    this.backward(distance)
  }

  /**
   * Moves to a place, without turning.
   * @param {number} x
   * @param {number} y
   */
  goto(x, y) {
    this.#moveTo([checkNumber("x", x), checkNumber("y", y)])
  }

  /**
   * The same as {@link goto}.
   * @param {number} x
   * @param {number} y
   */
  setxy(x, y) {
    this.goto(x, y)
  }

  /**
   * Moves across and down by a distance, without turning.
   * @param {number} x
   * @param {number} y
   */
  moveby(x, y) {
    this.goto(this.#position[0] + checkNumber("x", x), this.#position[1] + checkNumber("y", y))
  }

  /**
   * Short for {@link moveby}.
   * @param {number} x
   * @param {number} y
   */
  mb(x, y) {
    this.moveby(x, y)
  }

  /** Moves back to where it started, without turning. */
  home() {
    this.#moveTo([...this.#start])
  }

  /** Short for {@link home}. */
  hm() {
    this.home()
  }

  /**
   * Moves to a place without drawing.
   * @param {number} x
   * @param {number} y
   */
  jumpto(x, y) {
    this.position = [checkNumber("x", x), checkNumber("y", y)]
    this.#open = false
  }

  /**
   * Short for {@link jumpto}.
   * @param {number} x
   * @param {number} y
   */
  jump(x, y) {
    this.jumpto(x, y)
  }

  // Turning

  /** Turns right, which is clockwise. @param {number} angle */
  right(angle) {
    this.heading += checkNumber("angle", angle)
  }

  /** Short for {@link right}. @param {number} angle */
  rt(angle) {
    this.right(angle)
  }

  /** Turns left, which is anticlockwise. @param {number} angle */
  left(angle) {
    this.heading -= checkNumber("angle", angle)
  }

  /** Short for {@link left}. @param {number} angle */
  lt(angle) {
    this.left(angle)
  }

  /** Turns to face a direction. 0 is right. @param {number} angle */
  setheading(angle) {
    this.heading = checkNumber("angle", angle)
  }

  /** Short for {@link setheading}. @param {number} angle */
  seth(angle) {
    this.setheading(angle)
  }

  // The pen

  /** Lifts or lowers the pen. @param {boolean} isDown */
  setPenDown(isDown) {
    this.penDown = checkFlag("isDown", isDown)
    if (!isDown) this.#open = false
  }

  /** Lifts the pen, so moving doesn't draw. */
  penup() {
    this.setPenDown(false)
  }

  /** Short for {@link penup}. */
  pu() {
    this.setPenDown(false)
  }

  /** Lowers the pen, so moving draws. */
  pendown() {
    this.setPenDown(true)
  }

  /** Short for {@link pendown}. */
  pd() {
    this.setPenDown(true)
  }

  /**
   * Moves everything that's drawn from here on, without moving the turtle.
   * @param {number} x
   * @param {number} y
   */
  setOffset(x, y) {
    this.#offset = [checkNumber("x", x), checkNumber("y", y)]
  }

  // Commands as text

  /**
   * Runs one command, such as `"forward 100"`. If it can't, it warns in the console and
   * carries on.
   * @param {string} commandLine
   */
  processCommand(commandLine) {
    runCommand(this, checkText("commandLine", commandLine))
  }

  /**
   * Clears the drawing, then runs a command from each line of some text.
   * @param {string} commandInput
   */
  drawCommands(commandInput) {
    checkText("commandInput", commandInput)
    this.reset()
    for (const line of commandInput.split("\n")) if (line.trim()) this.processCommand(line)
  }

  // Lines from elsewhere

  /**
   * Draws a line from its points. The turtle doesn't move, and `offset` isn't used.
   * @param {LineGroup | readonly Point[]} lineGroup
   */
  addLineGroup(lineGroup) {
    const line = readLine("lineGroup", lineGroup)
    if (!line) return
    const { strokeColour = this.strokeColour, strokeWidth = this.strokeWidth } =
      /** @type {Partial<LineGroup>} */ (lineGroup)
    const points = line.closed ? [...line.points, line.points[0]] : line.points
    this.#drawn.push({
      points,
      closed: false,
      strokeColour: checkText("strokeColour", strokeColour),
      strokeWidth: checkPositive("strokeWidth", strokeWidth),
    })
    this.#open = false
    this.#changed()
  }

  /** Draws several lines from their points. @param {Iterable<LineGroup | readonly Point[]>} lineGroups */
  addLineGroups(lineGroups) {
    for (const lineGroup of lineGroups) this.addLineGroup(lineGroup)
  }

  // Capturing

  /** Whether moves are being captured, rather than drawn. */
  get capturing() {
    return this.#captured !== null
  }

  /** Starts keeping the points the turtle visits, rather than drawing. */
  startCapture() {
    this.#captured = []
  }

  /**
   * Stops capturing, and goes back to drawing.
   * @returns {Array<[number, number]>} Everywhere the turtle went with its pen down.
   */
  endCapture() {
    const points = this.#captured ?? []
    this.#captured = null
    this.#open = false
    return points
  }

  // In the browser

  /** An element that holds the drawing and a download link. Making it needs a browser. @returns {HTMLElement} */
  get element() {
    return this.#build().wrapper
  }

  /** The drawing's `<svg>` element, inside {@link element}. @returns {SVGSVGElement} */
  get svg() {
    return this.#build().svg
  }

  /**
   * Updates the element now. It updates by itself soon after anything changes, so you only
   * need this to read it straight away, or after changing how it looks.
   */
  render() {
    if (!this.#dom) return
    const { svg } = this.#dom
    const { width, height } = this
    svg.setAttribute("width", String(width))
    svg.setAttribute("height", String(height))
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`)
    svg.innerHTML = this.#markup()
  }

  /** The same as {@link render}. */
  update() {
    this.render()
  }

  /** Downloads the drawing as an SVG file. This needs a browser. */
  downloadSVG() {
    const url = URL.createObjectURL(new Blob([this.toSVG()], { type: "image/svg+xml" }))
    const link = document.createElement("a")
    link.href = url
    link.download = `${this.filename}.svg`
    document.body.append(link)
    link.click()
    link.remove()
    // Some browsers haven't read it yet when click() returns.
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  #build() {
    if (this.#dom) return this.#dom
    const wrapper = document.createElement("div")
    wrapper.classList.add("turtleman-container")
    const svg = document.createElementNS(SVG_NS, "svg")
    const link = document.createElement("a")
    link.textContent = "Download SVG"
    link.href = "#"
    link.style.display = "none"
    link.addEventListener("click", (event) => {
      event.preventDefault()
      this.downloadSVG()
    })
    wrapper.addEventListener("mouseenter", () => {
      link.style.display = "block"
    })
    wrapper.addEventListener("mouseleave", () => {
      link.style.display = "none"
    })
    wrapper.append(svg, link)
    this.#dom = { wrapper, svg }
    this.render()
    return this.#dom
  }

  /** Waits until the current code has finished, so drawing many lines only renders once. */
  #changed() {
    if (!this.#dom || this.#queued) return
    this.#queued = true
    queueMicrotask(() => {
      this.#queued = false
      this.render()
    })
  }

  /** @param {[number, number]} to */
  #moveTo(to) {
    const from = this.#position
    this.#position = to
    if (!this.penDown) return
    if (this.#captured) {
      if (!this.#captured.length) this.#captured.push([...from])
      this.#captured.push([...to])
      return
    }
    const { strokeColour, strokeWidth } = this
    const [dx, dy] = this.#offset
    /** @type {[number, number]} */
    const start = [from[0] + dx, from[1] + dy]
    /** @type {[number, number]} */
    const end = [to[0] + dx, to[1] + dy]
    const last = this.#drawn[this.#drawn.length - 1]
    const carriesOn =
      this.#open &&
      last.strokeColour === strokeColour &&
      last.strokeWidth === strokeWidth &&
      isAt(last.points[last.points.length - 1], start)
    if (carriesOn) last.points.push(end)
    else this.#drawn.push({ points: [start, end], closed: false, strokeColour, strokeWidth })
    this.#open = true
    this.#changed()
  }
}

export { Turtleman }
