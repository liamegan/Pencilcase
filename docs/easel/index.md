---
title: Introduction
---

# Introduction

Easel shows your lines as SVG, straight into a page or as a file. {.lead}

The other packages give you lines and leave drawing them to you. Easel is the short way to do that, in one call.

<Example src="easel/layers" label="The word Easel written over a grid with some of its cells filled" />

<<< @/easel/examples/layers.js

## What it does

- **[Styles layers](/easel/guides/layers).** Each has its own colour, width and fill, and lines can differ within one.
- **[Draws in a page](/easel/guides/in-a-page).** Call it again to redraw, such as when a slider moves.
- **[Writes files](/easel/guides/files).** The same layers make a whole SVG file, in Node or a browser.

It takes lines from every Pencilcase package as they are, and your own points or path data too. It has no dependencies.

## Easel or Penup

Easel is for looking at a drawing, so it shows exactly what you give it. [Penup](/penup/) is for plotting one, so it changes the lines to suit a pen. [Screen or paper](/screen-or-paper) compares them, and shows how to use both.

## What it leaves to you

Easel only draws. It doesn't zoom, animate or listen for clicks, and it doesn't draw to a canvas.

Start with [installation](/easel/getting-started/installation), then [your first layers](/easel/getting-started/first-layers).
