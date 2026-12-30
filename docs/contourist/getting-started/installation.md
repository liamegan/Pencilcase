# Installation

Install Contourist from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install contourist
```

```sh [pnpm]
pnpm add contourist
```

```sh [yarn]
yarn add contourist
```

:::

Everything is a named export:

```js
import { trace, fromPolygons } from "contourist"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { trace, fromPolygons } from "https://cdn.jsdelivr.net/npm/contourist@0/dist/index.js"
</script>
```
