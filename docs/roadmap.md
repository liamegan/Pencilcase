# Roadmap

What might join Pencilcase next, roughly in order. Nothing here is available yet, and the names may change. {.lead}

Every package will swap artwork as plain points: lists of `[x, y]`, or `{ points, closed }`. None will depend on another's classes, so you can use each one alone.

SVGriddle has [a roadmap of its own](/svgriddle/roadmap).

## Next: plotting

**`penup`** gets lines from any package ready for a pen plotter.

- Cuts lines off at the edge of the page, or at a margin.
- Drops points you wouldn't miss, removes lines drawn twice, and joins lines that meet.
- Orders lines so the pen travels less between them.
- Estimates how long the plot will take.
- Writes an SVG with a layer for each pen.

## Shape operations

For any shape, whether or not it came from a grid.

- **Clip** keeps the parts of lines that fall inside a shape.
- **Hatch** fills a shape with straight lines at any angle and spacing.
- **Merge** joins shapes into one, without the lines between them.
- **Inset** shrinks a shape, to leave a gap or allow for the pen's width.

Clip and hatch come first. Merge and inset are harder, because a shape can split or vanish as it changes. Contourist's rings already step inwards from a shape, so inset may not need to be separate.

SVGriddle's plans for [drawing inside cells](/svgriddle/roadmap#drawing-inside-cells) would build on these.

## Single-line lettering

Ordinary fonts are outlines, so a plotter draws round every letter. This would turn text into single pen strokes, and give the letter widths that Contourist needs to [place letters along a line](/contourist/drawing/placing).

It would start with one font and basic Latin letters. The font isn't chosen yet, and its licence has to allow sharing it in a package.

## Flow fields

Evenly spaced lines that follow a field of angles or noise, and bend around obstacles.

## Packing and scattering

Fill a shape with circles, dots or motifs. Evenly spread points come first, then packed circles, then motifs of any shape. The same seed would always give the same result.

## Existing projects

- **[Turtleman](https://github.com/liamegan/Turtleman)**, for turtle graphics, would move here and keep its name on npm. It would gain tests and types, and return its lines as points.
- **Grid plotter**, a page for designing grids with SVGriddle, would be the first tool in `apps/`. It would export its files through `penup`.
- **Drawer** would stay a separate project that builds on these packages. It adds sheets, pens, 3D and hiding lines behind others.
