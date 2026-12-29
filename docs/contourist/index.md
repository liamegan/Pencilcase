---
title: Introduction
---

# Introduction

Contourist turns a shape into lines, then gives you ways to draw along them. {.lead}

<Example src="contourist/rings" label="Rings stepping inward from a wavy blob" />

<<< @/contourist/examples/rings.js

## What it does

- **Lines.** Rings that step inward, waves that leave from chosen sides, spirals, hatching and skeletons. Shapes can split, merge and have holes.
- **Character.** Noise, wobble, twist, and gaps drawn by [a rule you write](/contourist/lines/chaos).
- **A surface to draw on.** Every line knows its position, direction and normal at any point, so you can [set letters on it](/contourist/drawing/placing), [bend artwork to it](/contourist/drawing/warping) or run other lines beside it.

It returns points and strings and never touches the DOM, so the same code runs in an interactive page and in a Node script that writes files. It has no dependencies.

## What it leaves to you

Contourist isn't a renderer, and it doesn't load fonts or images. You bring the shape, as polygons or as pixels from a canvas, and put the lines on the page yourself. [Shapes](/contourist/lines/shapes) has recipes for text and pictures.

Start with [installation](/contourist/getting-started/installation), then [your first drawing](/contourist/getting-started/first-drawing).
