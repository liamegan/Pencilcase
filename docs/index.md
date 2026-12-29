---
title: Overview
---

# Pencilcase

Small libraries for drawing with code, on screen or with a pen plotter. {.lead}

They return points and SVG strings and never touch the DOM, so the same code runs in an interactive page and in a Node script that writes files. Use one on its own, or put them together.

## SVGriddle

Overlay grids and get every cell they enclose, with joined-up strokes for pen plotters. Reach for it when you want to divide a page up.

<Example src="svgriddle/first-grid" label="A square grid with a polar grid over it" :height="300" />

[Read the SVGriddle docs](/svgriddle/)

## Contourist

Turn any shape into contour lines, waves, spirals and hatching, then draw letters, shapes and other lines along them. Reach for it when you have a shape to fill or follow.

<Example src="contourist/rings" label="Rings stepping inward from a wavy blob" :height="300" />

[Read the Contourist docs](/contourist/)

## Together

SVGriddle's cells are shapes, so Contourist can fill them. Here every cell of a grid has rings of its own:

<Example src="contourist/cells" label="A grid where each cell is filled with its own rings" :height="300" />

[See how it's done](/contourist/lines/shapes#from-svgriddle)

More packages are planned, starting with one for pen plotting. See the [roadmap](/roadmap).
