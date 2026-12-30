---
title: Introduction
---

# Introduction

Easel draws lines as SVG, straight into a page or as a file. {.lead}

The other packages give you lines and leave drawing them to you. Easel is the short way to do that, in one call.

<Example src="easel/layers" label="The word Easel written over a grid with some of its cells filled" />

<<< @/easel/examples/layers.js

## What it does

- **[Styles layers](/easel/guides/layers).** Each has its own colour, width and fill, and lines can differ within one.
- **[Draws in a page](/easel/guides/in-a-page).** Call it again to redraw, such as when a slider moves.
- **[Writes files](/easel/guides/files).** The same layers make a whole SVG file, in Node or a browser.

It takes lines from every Pencilcase package as they are, and your own points or path data too. It has no dependencies.

## Easel or Penup

Easel shows exactly what you give it. [Penup](/penup/) gets a drawing ready for paper: it cuts lines to the page, removes doubled ones and puts them in a quick order.

Both take layers of points with a `name`, `stroke` and `strokeWidth`, so you can look at a drawing with Easel while you work and plot it with Penup when it's done.

## What it leaves to you

Easel only draws. It doesn't zoom, animate or listen for clicks, and it doesn't draw to a canvas.

Start with [installation](/easel/getting-started/installation), then [your first layers](/easel/getting-started/first-layers).
