---
title: Introduction
---

# Introduction

SVGriddle overlays grids and gives you the cells. Combine any mix of grids, and it works out every enclosed shape they make. {.lead}

<Example src="svgriddle/first-grid" label="A square grid with a polar grid over it" />

<<< @/svgriddle/examples/first-grid.js

## What it does

- **Grids.** Square, triangular, hexagonal, concentric and polar, or [your own](/svgriddle/grids/custom). Each is a plain object you can save as JSON.
- **Cells.** Every enclosed region, including ones with holes. Ask for a cell's SVG path, area, neighbours or outline points, or find the cell under the pointer.
- **Edges.** Every line and corner, and what's next to it, with [snapping](/svgriddle/guides/finding) for drawing tools.
- **Strokes.** The lines joined up for a pen plotter, with nothing drawn twice.

It returns data and strings and never touches the DOM, so the same code runs in an interactive page and in a Node script that writes files.

## What it leaves to you

SVGriddle isn't a renderer, and it has no React bindings or built-in interaction. You put its paths on the page and handle the pointer yourself. [Interactive apps](/svgriddle/guides/interactive-apps) shows how little that takes.

Start with [installation](/svgriddle/getting-started/installation), then [your first grid](/svgriddle/getting-started/first-grid).
