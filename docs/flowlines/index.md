---
title: Introduction
---

# Introduction

Flowlines fills a shape with evenly spaced lines that follow noise, or any directions you choose. {.lead}

<Example src="flowlines/swirls" label="Evenly spaced lines swirling through noise" />

<<< @/flowlines/examples/swirls.js

## What it does

- **[Follows a field](/flowlines/guides/fields).** Use the noise that's built in, or write your own function.
- **[Keeps lines evenly spaced](/flowlines/guides/spacing).** The spacing can change across the page, and lines can be broken into dashes.
- **[Stands out from edges](/flowlines/guides/normals)**, like fur, or runs alongside them.
- **[Flows round obstacles](/flowlines/guides/obstacles)**, like water round stones.

It fills any shape made of loops, including [SVGriddle's cells](/svgriddle/cells/working-with-cells). The same input always gives the same lines.

## Flowlines or Contourist

Flowlines follows directions that you choose, and the shape only cuts the lines off. With [Contourist](/contourist/), the lines come from the shape itself, as rings inside it or waves leaving its sides.

## What it leaves to you

Flowlines doesn't draw anything or write files. Pass the lines you get to [Easel](/easel/) to show them, or to [Penup](/penup/) to plot them.

Start with [installation](/flowlines/getting-started/installation), then [your first flow](/flowlines/getting-started/first-flow).
