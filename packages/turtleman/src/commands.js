/** @typedef {import("./turtleman.js").Turtleman} Turtleman */

/** @type {Record<string, (turtle: Turtleman, numbers: number[], text: string) => void>} */
const COMMANDS = {
  forward: (turtle, [distance]) => turtle.forward(distance),
  backward: (turtle, [distance]) => turtle.backward(distance),
  goto: (turtle, [x, y]) => turtle.goto(x, y),
  moveby: (turtle, [x, y]) => turtle.moveby(x, y),
  jumpto: (turtle, [x, y]) => turtle.jumpto(x, y),
  home: (turtle) => turtle.home(),
  right: (turtle, [angle]) => turtle.right(angle),
  left: (turtle, [angle]) => turtle.left(angle),
  setheading: (turtle, [angle]) => turtle.setheading(angle),
  penup: (turtle) => turtle.penup(),
  pendown: (turtle) => turtle.pendown(),
  setcolour: (turtle, _, colour) => {
    turtle.strokeColour = colour || "black"
  },
  setwidth: (turtle, [width]) => {
    turtle.strokeWidth = width || 2
  },
}

/** @type {Record<string, string>} */
const SHORT = {
  fd: "forward",
  fw: "forward",
  bk: "backward",
  setxy: "goto",
  mb: "moveby",
  jump: "jumpto",
  hm: "home",
  rt: "right",
  lt: "left",
  seth: "setheading",
  pu: "penup",
  pd: "pendown",
  setcolor: "setcolour",
  color: "setcolour",
  colour: "setcolour",
  sc: "setcolour",
  width: "setwidth",
  sw: "setwidth",
}

/**
 * Runs one line of text as a command, or warns that it can't.
 * @type {(turtle: Turtleman, line: string) => void}
 */
const runCommand = (turtle, line) => {
  const [word, ...rest] = line.trim().split(/\s+/)
  const name = word.toLowerCase()
  const full = Object.hasOwn(SHORT, name) ? SHORT[name] : name
  if (!Object.hasOwn(COMMANDS, full)) {
    console.warn(`Unknown command: ${line.trim()}`)
    return
  }
  try {
    COMMANDS[full](turtle, rest.map(Number), rest.join(" "))
  } catch (error) {
    console.warn(`Skipped "${line.trim()}": ${/** @type {Error} */ (error).message}`)
  }
}

export { runCommand }
