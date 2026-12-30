---
title: Introduction
---

# Introduction

Lettering writes text as single pen strokes. {.lead}

Ordinary fonts are outlines, so a plotter draws round every letter. Lettering draws along it instead, which is quicker and stays crisp at small sizes.

<Example src="lettering/title" label="A title written in single strokes" />

<<< @/lettering/examples/title.js

## What it does

- **[Sets text](/lettering/guides/setting-text).** It aligns, wraps and spaces text, with the right gap between each pair of letters.
- **[Follows lines](/lettering/guides/along-a-line).** It gives you each letter to place where you like, such as along Contourist's lines.
- **[Reads other fonts](/lettering/guides/fonts).** It comes with one, and can use any SVG font.

It returns plain points and never touches the DOM, so the same code runs in an interactive page and in a Node script that writes files. It has no dependencies.

## What it leaves to you

Lettering doesn't draw anything or write files. Pass the lines you get to [Easel](/easel/) to show them, or to [Penup](/penup/) to plot them. It can't use ordinary TTF and OTF fonts, or write from right to left.

Start with [installation](/lettering/getting-started/installation), then [your first words](/lettering/getting-started/first-words).
