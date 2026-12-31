# Vertices and edges

A combined grid is made of vertices, where lines meet or end, and the edges between them. {.lead}

Here each grid's own edges are drawn in a different colour.

<Example src="svgriddle/edges" label="A triangular grid with a thicker polar grid over it, each in its own colour" />

<<< @/svgriddle/examples/edges.js

## Vertices

`grid.vertices` lists every vertex. Each has an `x` and a `y`, and:

| Member | What it gives you |
| --- | --- |
| `cells()` | The cells that meet there, clockwise on screen |
| `neighbours()` | The vertices an edge joins it to, clockwise on screen |

`cell.vertices()` goes the other way, and lists the vertices round a cell. Unlike `polygons()`, it adds no extra points along curves. It does include vertices part-way along a side, where another cell's line ends.

## Edges

`grid.edges` lists every piece of line between two vertices. No line is there twice, even where grids overlap.

| Member | What it gives you |
| --- | --- |
| `ends` | The vertices at its start and end |
| `length` | Its length, along the curve for an arc |
| `midpoint` | The `[x, y]` halfway along it |
| `cells()` | The cells on either side: two, or one at the page's edge or for a loose end |
| `grid` | The grid it came from, or `null` for the page's own edges |
| `path()` | SVG path data |
| `line(flatness)` | Its points, as `{ points, closed }` |

A circle that nothing touches is one edge with no `ends`.

## Draw only some edges

`strokes()` and `strokeLines()` take edges as well as cells, and join them into long strokes:

```js
const short = grid.edges.filter((edge) => edge.length < 10)
grid.strokes(short)
```

`edge.grid` is the same object you gave `combine`, so you can compare it directly. Use that to [give each grid its own pen](/svgriddle/guides/pen-plotting#a-pen-for-each-grid).

## Walk through a grid

Follow neighbours from one vertex to the next to grow a path along the lines:

```js
let vertex = grid.vertices[0]
const walk = [vertex]
for (let i = 0; i < 50; i++) {
  const next = vertex.neighbours().filter((other) => !walk.includes(other))
  if (!next.length) break
  vertex = next[Math.floor(Math.random() * next.length)]
  walk.push(vertex)
}
```
