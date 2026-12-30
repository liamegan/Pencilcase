# Installation

Install Penup from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install @liamegan1/penup
```

```sh [pnpm]
pnpm add @liamegan1/penup
```

```sh [yarn]
yarn add @liamegan1/penup
```

:::

Everything is a named export:

```js
import { plan } from "@liamegan1/penup"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { plan } from "https://cdn.jsdelivr.net/npm/@liamegan1/penup@0/dist/index.js"
</script>
```
