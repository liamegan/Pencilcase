import { defineConfig } from "vite"

// Goes live inside the docs site, so it builds into it. Build the docs first: they clear the folder.
export default defineConfig({
  base: "/Pencilcase/grid-plotter/",
  build: { outDir: "../../docs/.vitepress/dist/grid-plotter", emptyOutDir: true },
})
