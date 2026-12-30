# Installation

Install Flowlines from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install @liamegan1/flowlines
```

```sh [pnpm]
pnpm add @liamegan1/flowlines
```

```sh [yarn]
yarn add @liamegan1/flowlines
```

:::

Everything is a named export:

```js
import { curl, flow, noise } from "@liamegan1/flowlines"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { curl, flow, noise } from "https://cdn.jsdelivr.net/npm/@liamegan1/flowlines@0/dist/index.js"
</script>
```
