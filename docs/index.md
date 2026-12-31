---
title: Overview
---

# Pencilcase

Small libraries for drawing with code, on screen or with a pen plotter. {.lead}

Nearly everything works on plain points without touching the DOM, so the same code runs in an interactive page and in a Node script that writes files. Use one on its own, or put them together.

## SVGriddle

Overlay grids and get every cell they enclose, with joined-up strokes for pen plotters. Reach for it when you want to divide a page up.

<Example src="svgriddle/first-grid" label="A square grid with a polar grid over it" :height="300" />

[Read the SVGriddle docs](/svgriddle/)

## Contourist

Turn any shape into contour lines, waves, spirals and hatching, then draw letters, shapes and other lines along them. Reach for it when you have a shape to fill or follow.

<Example src="contourist/rings" label="Rings stepping inward from a wavy blob" :height="300" />

[Read the Contourist docs](/contourist/)

## Cutout

Cut lines to any shape, fill it with hatching, or merge and inset shapes. Reach for it when artwork should stop at an edge.

<Example src="cutout/clip" label="Waves cut to the inside or the outside of a star" :height="300" />

[Read the Cutout docs](/cutout/)

## Easel

Show lines as SVG, straight into a page or as a file. Reach for it when you have lines from any of the other packages and want to see them. To plot them, use [Penup](#penup).

<Example src="easel/fade" label="Rings that get wider and change colour towards the middle of a blob" :height="300" />

[Read the Easel docs](/easel/)

## Flowlines

Fill a shape with evenly spaced lines that follow noise, or any directions you choose. Reach for it when you want swirls, currents or wind, with or without something in the way.

<Example src="flowlines/rocks" label="Lines flowing round three rocks" :height="300" />

[Read the Flowlines docs](/flowlines/)

## Lettering

Write text as single pen strokes, rather than outlines. Reach for it when a drawing needs a title, a signature or a poem.

<Example src="lettering/along" label="A sentence repeated along every ring of a blob" :height="300" />

[Read the Lettering docs](/lettering/)

## Penup

Get lines ready for a pen plotter: tidy them, order them to save time, and write an SVG with a layer for each pen. Reach for it when a drawing is finished and you want it on paper. To show it on screen, use [Easel](#easel).

<Example src="penup/travel" label="A honeycomb, with dashes where the pen travels between lines" :height="300" />

[Read the Penup docs](/penup/)

## Scatter

Fill a shape with evenly spread points, or with circles or motifs that fit together. Reach for it when you want dots, bubbles, or a place to put each of many motifs.

<Example src="scatter/bubbles" label="A blob filled with circles of many sizes" :height="300" />

[Read the Scatter docs](/scatter/)

## Turtleman

Draw with turtle graphics, like Logo. Reach for it when a drawing grows, repeats or branches, or when you're learning to draw with code.

<Example src="turtleman/tree" label="A branching tree" :height="300" />

[Read the Turtleman docs](/turtleman/)

## Together

SVGriddle's cells are shapes, so Contourist can fill them. Here every cell of a grid has rings of its own:

<Example src="contourist/cells" label="A grid where each cell is filled with its own rings" :height="300" />

[See how it's done](/contourist/lines/shapes#from-svgriddle), then [plot the grid and its rings with two pens](/penup/guides/layers).

## Screen or paper

Easel and Penup both take layers of lines, so you can design with one and plot with the other. [See how they differ](/screen-or-paper).

## Grid plotter

A page for designing grids without writing any code. Overlay them, draw in the cells they make, then export a file for your plotter. It's built with SVGriddle and Penup.

[Open the grid plotter](https://liamegan.github.io/Pencilcase/grid-plotter/)

## Use it with a coding agent

There's a [skill](https://github.com/liamegan/Pencilcase/tree/main/skills/pencilcase) that teaches agents such as Claude Code which package to pick, and how to use them together. Add it with:

```sh
npx skills add liamegan/Pencilcase
```

Then ask for a drawing.

The [roadmap](/roadmap) has what might come next.
