# Roadmap

What might join Pencilcase next, roughly in order. Nothing here is available yet, and the names may change. {.lead}

Every package will swap artwork as plain points: lists of `[x, y]`, or `{ points, closed }`. None will depend on another's classes, so you can use each one alone.

SVGriddle has [a roadmap of its own](/svgriddle/roadmap).

## More for Cutout

[Cutout](/cutout/) clips and hatches shapes now. These would come next:

- **Merge** joins shapes into one, without the lines between them.
- **Inset** shrinks a shape, to leave a gap or allow for the pen's width.

Both are hard, because a shape can split or vanish as it changes. Until then, [Contourist's rings](/cutout/guides/shapes#from-contourist) can stand in for an inset.

## More for Scatter

[Scatter](/scatter/) spreads points and packs circles now. Packing motifs of any shape would come next, so that they fit together closely.

## Existing projects

- **[Turtleman](https://github.com/liamegan/Turtleman)**, for turtle graphics, would move here and keep its name on npm. It would gain tests and types, and return its lines as points.
- **Drawer** would stay a separate project that builds on these packages. It adds sheets, pens, 3D and hiding lines behind others.
