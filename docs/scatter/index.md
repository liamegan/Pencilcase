---
title: Introduction
---

# Introduction

Scatter fills a shape with evenly spread points, or with circles that fit together without overlapping. {.lead}

<Example src="scatter/bubbles" label="A blob filled with circles of many sizes, with sliders for their size and gap" />

<<< @/scatter/examples/bubbles.js

## What it does

- **[Spreads points](/scatter/guides/points)** evenly, but not in a pattern. The spacing can change across the page, to shade a drawing.
- **[Places motifs](/scatter/guides/points#place-something-on-each-point)** without them bumping into each other.
- **[Packs circles](/scatter/guides/circles)**, from the largest down to the smallest that fits.

It fills any shape made of loops, including [SVGriddle's cells](/svgriddle/cells/working-with-cells). The same input always gives the same result, and changing the `seed` gives you another.

## What it leaves to you

Scatter doesn't draw anything or write files. Pass what you get to [Easel](/easel/) to show it, or to [Penup](/penup/) to plot it.

Circles are the only shape it can pack closely. For other motifs, spread points far enough apart for them to fit.

Start with [installation](/scatter/getting-started/installation), then [your first scatter](/scatter/getting-started/first-scatter).
