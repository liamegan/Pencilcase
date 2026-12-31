import type { DefaultTheme } from "vitepress"

export type Package = {
  /** Folder name, in both `packages/` and `docs/` */
  name: string
  title: string
  description: string
  /** Links are relative to the package's docs folder */
  sidebar: DefaultTheme.SidebarItem[]
}

export const packages: Package[] = [
  {
    name: "contourist",
    title: "Contourist",
    description:
      "Turn any shape into contour lines, waves, spirals and hatching, then draw letters, shapes and other lines along them.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first drawing", link: "/getting-started/first-drawing" },
        ],
      },
      {
        text: "Making lines",
        items: [
          { text: "Shapes", link: "/lines/shapes" },
          { text: "Kinds of line", link: "/lines/kinds" },
          { text: "Waves and obstacles", link: "/lines/waves" },
          { text: "Gaps, wobble and noise", link: "/lines/chaos" },
        ],
      },
      {
        text: "Drawing on lines",
        items: [
          { text: "Positions and normals", link: "/drawing/positions" },
          { text: "Letters and shapes", link: "/drawing/placing" },
          { text: "Bending artwork", link: "/drawing/warping" },
          { text: "Broken lines", link: "/drawing/broken-lines" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Interactive apps", link: "/guides/interactive-apps" },
          { text: "Pen plotting", link: "/guides/pen-plotting" },
          { text: "Precision and speed", link: "/guides/precision" },
        ],
      },
    ],
  },
  {
    name: "cutout",
    title: "Cutout",
    description: "Cut lines to any shape, fill it with hatching, or merge and inset shapes, as plain points for pen plotters and SVG.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first cutout", link: "/getting-started/first-cutout" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Shapes", link: "/guides/shapes" },
          { text: "Clipping", link: "/guides/clipping" },
          { text: "Hatching", link: "/guides/hatching" },
          { text: "Merging", link: "/guides/merging" },
          { text: "Insetting", link: "/guides/insetting" },
        ],
      },
    ],
  },
  {
    name: "easel",
    title: "Easel",
    description: "Draw lines as SVG, straight into a page or as a file, from points or path data.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first layers", link: "/getting-started/first-layers" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Layers", link: "/guides/layers" },
          { text: "In a page", link: "/guides/in-a-page" },
          { text: "Files", link: "/guides/files" },
        ],
      },
    ],
  },
  {
    name: "flowlines",
    title: "Flowlines",
    description:
      "Fill a shape with evenly spaced lines that follow noise or any field, and bend round obstacles.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first flow", link: "/getting-started/first-flow" },
          { text: "The functions", link: "/getting-started/functions" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Fields", link: "/guides/fields" },
          { text: "Your own noise", link: "/guides/noise" },
          { text: "Spacing", link: "/guides/spacing" },
          { text: "Obstacles", link: "/guides/obstacles" },
          { text: "Normals", link: "/guides/normals" },
        ],
      },
    ],
  },
  {
    name: "lettering",
    title: "Lettering",
    description: "Write text as single pen strokes, as plain points for pen plotters, laser cutters and SVG.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first words", link: "/getting-started/first-words" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Setting text", link: "/guides/setting-text" },
          { text: "Along a line", link: "/guides/along-a-line" },
          { text: "Fonts", link: "/guides/fonts" },
        ],
      },
    ],
  },
  {
    name: "penup",
    title: "Penup",
    description:
      "Get lines ready for a pen plotter: tidy them, order them to save time, and write an SVG with a layer for each pen.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first plot", link: "/getting-started/first-plot" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Layers and pens", link: "/guides/layers" },
          { text: "Tidying lines", link: "/guides/tidying" },
          { text: "Estimating time", link: "/guides/time" },
        ],
      },
    ],
  },
  {
    name: "scatter",
    title: "Scatter",
    description:
      "Fill a shape with evenly spread points, or with circles and motifs packed so they never overlap.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first scatter", link: "/getting-started/first-scatter" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Points", link: "/guides/points" },
          { text: "Circles", link: "/guides/circles" },
          { text: "Motifs", link: "/guides/motifs" },
        ],
      },
    ],
  },
  {
    name: "svgriddle",
    title: "SVGriddle",
    description:
      "Overlay grids and get every enclosed cell as SVG paths, with joined-up strokes for pen plotters.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first grid", link: "/getting-started/first-grid" },
        ],
      },
      {
        text: "Grids",
        items: [
          { text: "Built-in grids", link: "/grids/built-in" },
          { text: "Custom grids", link: "/grids/custom" },
          { text: "Building controls", link: "/grids/controls" },
        ],
      },
      {
        text: "Cells",
        items: [
          { text: "Working with cells", link: "/cells/working-with-cells" },
          { text: "Drawing inside cells", link: "/cells/drawing-inside" },
          { text: "Merging cells", link: "/cells/merging" },
          { text: "Vertices and edges", link: "/cells/vertices-and-edges" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Interactive apps", link: "/guides/interactive-apps" },
          { text: "Finding and snapping", link: "/guides/finding" },
          { text: "Pen plotting", link: "/guides/pen-plotting" },
          { text: "Limits and precision", link: "/guides/limits" },
          { text: "Upgrading to 2.0", link: "/guides/upgrading" },
        ],
      },
    ],
  },
  {
    name: "turtleman",
    title: "Turtleman",
    description: "Draw with turtle graphics, like Logo, and get the lines as plain points or SVG.",
    sidebar: [
      {
        text: "Getting started",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Installation", link: "/getting-started/installation" },
          { text: "Your first drawing", link: "/getting-started/first-drawing" },
        ],
      },
      {
        text: "Guides",
        items: [
          { text: "Moving", link: "/guides/moving" },
          { text: "Commands as text", link: "/guides/commands" },
          { text: "Using the lines", link: "/guides/lines" },
          { text: "Upgrading to 2.0", link: "/guides/upgrading" },
        ],
      },
    ],
  },
]
