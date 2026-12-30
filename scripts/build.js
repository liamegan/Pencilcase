// Builds the package in the current folder for npm, as one file of code in dist/ and its
// types in types/. In the repo, packages run straight from src/, so this is only needed to
// publish. Shared code is copied in, as npm doesn't have that package.
import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { build } from "vite"

const root = process.cwd()
const { name, dependencies = {} } = JSON.parse(readFileSync("package.json", "utf8"))
const shared = "@liamegan1/shared"

for (const folder of ["dist", "types"]) rmSync(folder, { recursive: true, force: true })

await build({
  root,
  configFile: false,
  logLevel: "warn",
  build: {
    target: "es2022",
    minify: false,
    lib: { entry: "src/index.js", formats: ["es"], fileName: "index" },
    rolldownOptions: { external: Object.keys(dependencies) },
  },
})

// TypeScript mirrors every folder it reads from, and shared code is outside this one. So let
// it, then keep only this package's.
const temp = mkdtempSync(join(root, ".types-"))
try {
  const flags = ["--noEmit", "false", "--declaration", "--emitDeclarationOnly"]
  execFileSync("tsc", ["-p", "tsconfig.json", ...flags, "--rootDir", "..", "--outDir", temp], {
    stdio: "inherit",
  })
  renameSync(join(temp, basename(root), "src"), "types")
} finally {
  rmSync(temp, { recursive: true, force: true })
}

/** Every file the published types lead to. */
const reached = new Set()
const follow = (file) => {
  if (reached.has(file)) return
  reached.add(file)
  for (const [, path] of readFileSync(file, "utf8").matchAll(/(?:from|import\()\s*"(\.[^"]+)"/g)) {
    const next = resolve(dirname(file), path.replace(/\.js$/, ".d.ts"))
    if (existsSync(next)) follow(next)
  }
}
follow(resolve("types/index.d.ts"))
for (const file of [resolve("dist/index.js"), ...reached]) {
  if (readFileSync(file, "utf8").includes(shared))
    throw new Error(`${name} would be published with an import of ${shared}, in ${file}.`)
}
