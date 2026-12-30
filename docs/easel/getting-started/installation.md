# Installation

Install Easel from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install @liamegan1/easel
```

```sh [pnpm]
pnpm add @liamegan1/easel
```

```sh [yarn]
yarn add @liamegan1/easel
```

:::

Everything is a named export:

```js
import { draw, toSVG } from "@liamegan1/easel"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { draw, toSVG } from "https://cdn.jsdelivr.net/npm/@liamegan1/easel@0/dist/index.js"
</script>
```
