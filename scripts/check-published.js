// Packs every public package as it would be published, installs them all in an empty folder,
// and makes sure each one loads and type-checks there. In the repo they run from source, so
// nothing else would notice a broken build.
import { execFileSync } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const packages = readdirSync("packages")
  .map((folder) => ({ folder: resolve("packages", folder), ...JSON.parse(readFileSync(`packages/${folder}/package.json`, "utf8")) }))
  .filter((pkg) => !pkg.private)

const temp = mkdtempSync(join(tmpdir(), "pencilcase-"))
const run = (command, args, cwd = temp) => execFileSync(command, args, { cwd, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" })

try {
  for (const { folder } of packages) run("pnpm", ["pack", "--pack-destination", temp], folder)
  writeFileSync(join(temp, "package.json"), JSON.stringify({ private: true, type: "module" }))
  const packs = readdirSync(temp).filter((file) => file.endsWith(".tgz")).map((file) => `./${file}`)
  run("npm", ["install", "--no-audit", "--no-fund", ...packs])

  const lines = packages.map(({ name }, i) => `import * as p${i} from "${name}"`)
  const names = packages.map((_, i) => `p${i}`).join(", ")
  writeFileSync(join(temp, "load.js"), `${lines.join("\n")}
for (const loaded of [${names}]) if (!Object.keys(loaded).length) throw new Error("A package exports nothing.")
`)
  run("node", ["load.js"])

  writeFileSync(join(temp, "load.ts"), `${lines.join("\n")}\nexport const all = [${names}]\n`)
  const tsc = createRequire(join(packages[0].folder, "package.json")).resolve("typescript/bin/tsc")
  const flags = ["--noEmit", "--strict", "--target", "es2022", "--lib", "es2022,dom", "--module", "nodenext"]
  run("node", [tsc, ...flags, "load.ts"])
  console.log(`${packages.map(({ name, version }) => `${name} ${version}`).join(", ")}: all load and type-check`)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
