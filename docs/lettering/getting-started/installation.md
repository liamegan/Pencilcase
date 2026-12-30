# Installation

Install Lettering from npm, or load it straight into a page. {.lead}

## With npm

::: code-group

```sh [npm]
npm install @liamegan1/lettering
```

```sh [pnpm]
pnpm add @liamegan1/lettering
```

```sh [yarn]
yarn add @liamegan1/lettering
```

:::

Everything is a named export:

```js
import { write } from "@liamegan1/lettering"
```

It ships as ES modules with TypeScript types, runs in Node and every current browser, and has no dependencies.

## Without a build step

```html
<script type="module">
  import { write } from "https://cdn.jsdelivr.net/npm/@liamegan1/lettering@0/dist/index.js"
</script>
```

## Licence

The code is MIT. The font it comes with, [Relief SingleLine](https://github.com/isdat-type/Relief-SingleLine), is under the SIL Open Font License. You can sell or share anything you draw with it.
