# Installation

Install Turtleman from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install turtleman
```

```sh [pnpm]
pnpm add turtleman
```

```sh [yarn]
yarn add turtleman
```

:::

Everything is a named export:

```js
import { Turtleman } from "turtleman"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { Turtleman } from "https://cdn.jsdelivr.net/npm/turtleman@2/dist/index.js"
</script>
```
