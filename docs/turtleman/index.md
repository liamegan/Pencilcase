---
title: Introduction
---

# Introduction

Turtleman draws with turtle graphics, like Logo. You steer a turtle round the page, and it leaves a line behind it. {.lead}

<Example src="turtleman/polyspiral" label="A spiral made by moving forward a little further each time, then turning" />

<<< @/turtleman/examples/polyspiral.js

## What it does

- **[Moves and turns](/turtleman/guides/moving).** Say how far to go and how much to turn, and you never have to work out a position.
- **[Runs commands as text](/turtleman/guides/commands)**, so drawings can be typed in or saved.
- **[Gives you the lines](/turtleman/guides/lines)** as points, for every other package to use.
- **Draws itself.** In a page it makes its own SVG element, with a download link. In Node, `toSVG()` gives you the file.

## Turtleman or the others

Most packages here start with a shape and fill it. Turtleman starts with nothing, so use it for things that grow, repeat or branch, or when you're learning to draw with code.

If you're coming from version 1, see [what changed in 2.0](/turtleman/guides/upgrading).

Start with [installation](/turtleman/getting-started/installation), then [your first drawing](/turtleman/getting-started/first-drawing).
