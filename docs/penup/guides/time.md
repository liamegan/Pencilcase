# Estimating time

Find out roughly how long a plot will take before you start it. {.lead}

```js
const { seconds, layers } = plot.stats()

for (const layer of layers) {
  console.log(`${layer.name}: ${Math.round(layer.seconds / 60)} minutes`)
}
```

You get these in total, and for each of the `layers`:

| Value | What it is |
| --- | --- |
| `lines` | How many lines, with a pen lift for each. |
| `points` | How many points they have. |
| `penDown` | The distance drawn. |
| `penUp` | The distance travelled between lines, from `home` and back. |
| `seconds` | The rough time. |

Changing pens isn't included.

## Match your plotter

Pass the speeds you plot at:

```js
plot.stats({ drawSpeed: 40, travelSpeed: 120, liftTime: 0.25 })
```

| Option | Default | What it is |
| --- | --- | --- |
| `drawSpeed` | `50` | Units a second with the pen down. |
| `travelSpeed` | `150` | Units a second with the pen up. |
| `liftTime` | `0.3` | Seconds to lift the pen and lower it again. |

The defaults are a guess at a typical plotter, in millimetres. Time one real plot, then adjust them until the estimate matches.

## Why it's only rough

The estimate ignores speeding up and slowing down. A plotter rarely reaches full speed on short lines or tight corners, so a drawing full of them takes longer than it says. For work like that, use a lower `drawSpeed`.
