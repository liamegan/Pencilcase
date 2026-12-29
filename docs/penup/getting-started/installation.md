# Installation

Install Penup from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install penup
```

```sh [pnpm]
pnpm add penup
```

```sh [yarn]
yarn add penup
```

:::

Everything is a named export:

```js
import { plan } from "penup"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { plan } from "https://cdn.jsdelivr.net/npm/penup@0/src/index.js"
</script>
```
