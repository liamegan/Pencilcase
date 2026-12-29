# Broken lines

Gaps cut a line into parts. Each part remembers the line it came from. {.lead}

The dots carry on over the gaps in each ring:

<Example src="contourist/broken" label="Rings with gaps, and dots that carry on across them" />

<<< @/contourist/examples/broken.js

## Parts and wholes

- **`line.whole`** is the unbroken line, with any wobble it has. For a line with no gaps, it's the line itself.
- **`line.start`** is how far along the whole this part begins.
- **`line.source`** is a number shared by every part of the same line.

To stay on the drawn parts, draw along each line as usual. To carry on over the gaps, draw along `line.whole`, once for each `source`.

## Text that ignores the gaps

Place text along the whole line, then keep the letters that land on a drawn part:

```js
const letters = part.whole.place(widths)
const drawn = letters.filter(({ along }) => {
  const offset = (along - part.start + part.whole.length) % part.whole.length
  return offset <= part.length
})
```

The remainder is there because a part of a closed line can run past its start.

Lines shortened with `length` work the same way, and so do the results of `slice`.
