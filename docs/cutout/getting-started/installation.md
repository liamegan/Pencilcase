# Installation

Install Cutout from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install @liamegan1/cutout
```

```sh [pnpm]
pnpm add @liamegan1/cutout
```

```sh [yarn]
yarn add @liamegan1/cutout
```

:::

Everything is a named export:

```js
import { clip, hatch } from "@liamegan1/cutout"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { clip, hatch } from "https://cdn.jsdelivr.net/npm/@liamegan1/cutout@0/dist/index.js"
</script>
```
