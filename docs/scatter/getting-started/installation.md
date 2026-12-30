# Installation

Install Scatter from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install @liamegan1/scatter
```

```sh [pnpm]
pnpm add @liamegan1/scatter
```

```sh [yarn]
yarn add @liamegan1/scatter
```

:::

Everything is a named export:

```js
import { pack, scatter } from "@liamegan1/scatter"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { pack, scatter } from "https://cdn.jsdelivr.net/npm/@liamegan1/scatter@0/dist/index.js"
</script>
```
