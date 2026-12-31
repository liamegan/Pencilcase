---
title: Introduction
---

# Introduction

Penup gets lines ready for a pen plotter, so the pen spends less time in the air. {.lead}

This honeycomb was made from whole hexagons, so most of its edges are there twice. The dashes show the pen travelling between lines. Untick the box to see it before tidying.

<Example src="penup/travel" label="A honeycomb, with dashes where the pen travels between lines" />

<<< @/penup/examples/travel.js

## What it does

- **Fits the page.** Lines are cut off at the edge, or at a margin.
- **Tidies.** It [removes ink drawn twice, joins lines that meet](/penup/guides/tidying), and orders them so the pen travels less.
- **Splits by pen.** Each [layer](/penup/guides/layers) is one pen, and gets its own layer in the SVG.
- **Times it.** You get [a rough plotting time](/penup/guides/time) before you start.

It takes and returns plain points and never touches the DOM, so the same code runs in an interactive page and in a Node script that writes files. It has no dependencies.

## Penup or Easel

Penup is for plotting a drawing, so it changes the lines to suit a pen. [Easel](/easel/) is for looking at one, so it shows exactly what you give it, with fills and other styles. [Screen or paper](/screen-or-paper) compares them, and shows how to use both.

## What it leaves to you

Penup doesn't make artwork, draw in a page, read SVG files or drive a plotter. Bring lines from your own code, from [Contourist](/contourist/) or from [SVGriddle](/svgriddle/), then open the finished SVG in your plotter's software.

Start with [installation](/penup/getting-started/installation), then [your first plot](/penup/getting-started/first-plot).
