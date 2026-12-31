---
title: Introduction
---

# Introduction

Cutout cuts lines to any shape, or fills it with hatching. It merges and insets shapes too. {.lead}

A pen plotter ignores clip paths and draws everything, so Cutout cuts the lines themselves. Here it fills some of a grid's cells with hatching, and cuts one set of contour lines to fit others:

<Example src="cutout/cells" label="A grid with hatching in some cells and contour lines in others" />

<<< @/cutout/examples/cells.js

## What it does

- **[Clips](/cutout/guides/clipping).** It cuts lines exactly where they cross a shape's edge, and keeps the parts inside or outside.
- **[Hatches](/cutout/guides/hatching).** It fills a shape with parallel lines at any angle and spacing, as separate lines or a zigzag.
- **[Merges](/cutout/guides/merging).** It joins shapes into one, without the lines between them.
- **[Insets](/cutout/guides/insetting).** It shrinks or grows a shape by an even distance.

It takes and returns plain points and never touches the DOM, so the same code runs in an interactive page and in a Node script that writes files. It has no dependencies.

## What it leaves to you

Cutout doesn't draw anything or write files. Bring shapes from your own code, from [SVGriddle](/svgriddle/) or from [Contourist](/contourist/), and pass the lines you get to [Easel](/easel/) to show them, or to [Penup](/penup/) to plot them.

Start with [installation](/cutout/getting-started/installation), then [your first cutout](/cutout/getting-started/first-cutout).
