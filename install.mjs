#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import { access, cp, mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises"
import { homedir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url))
const rawArgs = process.argv.slice(2)
// `npm run <script> -- --force` makes npm consume `--force` itself instead of
// forwarding it, but it exposes the option to the script as npm_config_force.
const force =
  rawArgs.includes("--force") ||
  rawArgs.includes("-f") ||
  process.env.npm_config_force === "true" ||
  process.env.npm_config_force === "1"
const mode = rawArgs.find((arg) => arg === "project" || arg === "global")

if (!mode) {
  console.error("Usage: node install.mjs <project|global> [directory] [--force]")
  console.error("  project    Install into <directory>/.opencode/plugins/codex-plan")
  console.error("  global     Install into ~/.config/opencode/plugins/codex-plan")
  console.error("  directory  Project directory for project mode (default: current directory)")
  console.error("  --force    Replace an existing installation")
  process.exit(1)
}

const directoryOption = []
for (let index = 0; index < rawArgs.length; index += 1) {
  const arg = rawArgs[index]

  if (arg === mode || arg === "--force" || arg === "-f") continue

  if (arg === "--dir" || arg === "--cwd" || arg === "-C") {
    const value = rawArgs[index + 1]
    if (!value || value.startsWith("-")) {
      console.error(`${arg} requires a directory`)
      process.exit(1)
    }
    directoryOption.push(value)
    index += 1
    continue
  }

  if (arg.startsWith("--dir=")) {
    directoryOption.push(arg.slice("--dir=".length))
    continue
  }

  if (arg.startsWith("-")) {
    console.error(`Unknown option: ${arg}`)
    process.exit(1)
  }

  directoryOption.push(arg)
}

if (directoryOption.length > 1) {
  console.error(`Expected one project directory, got: ${directoryOption.join(", ")}`)
  process.exit(1)
}

if (mode === "global" && directoryOption.length > 0) {
  console.error("global mode does not take a project directory")
  process.exit(1)
}

const projectDirectory = path.resolve(directoryOption[0] ?? process.cwd())

function run(command, commandArgs, cwd) {
  const env = { ...process.env }
  // Do not let a top-level `npm run -- --force` force every nested npm command.
  delete env.npm_config_force

  const result = spawnSync([command, ...commandArgs].join(" "), {
    cwd,
    stdio: "inherit",
    shell: true,
    env,
  })

  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`${command} ${commandArgs.join(" ")} failed with exit code ${result.status ?? 1}`)
  }
}

async function exists(target) {
  try {
    await access(target)
    return true
  } catch (error) {
    if (error.code === "ENOENT") return false
    throw error
  }
}

if (mode === "project") {
  try {
    const info = await stat(projectDirectory)
    if (!info.isDirectory()) {
      console.error(`Project path is not a directory: ${projectDirectory}`)
      process.exit(1)
    }
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error(`Project directory does not exist: ${projectDirectory}`)
      process.exit(1)
    }
    throw error
  }
}

const configHome = process.env.XDG_CONFIG_HOME || path.join(homedir(), ".config")
const destinationDirectory =
  mode === "project"
    ? path.join(projectDirectory, ".opencode", "plugins", "codex-plan")
    : path.join(configHome, "opencode", "plugins", "codex-plan")

if (!force && (await exists(destinationDirectory))) {
  console.error(`Install target already exists: ${destinationDirectory}`)
  console.error("Re-run with --force to replace it.")
  process.exit(1)
}

try {
  if (!(await exists(path.join(sourceDirectory, "node_modules")))) {
    const hasLockfile = await exists(path.join(sourceDirectory, "package-lock.json"))
    run("npm", [hasLockfile ? "ci" : "install", "--no-audit", "--no-fund"], sourceDirectory)
  }

  run("npm", ["run", "build"], sourceDirectory)

  if (!(await exists(path.join(sourceDirectory, "dist", "server.js")))) {
    throw new Error("Build did not produce dist/server.js")
  }
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

// Install into a sibling directory first so a failed install never leaves a
// half-written plugin behind. Keep staging outside `plugins/` so OpenCode does
// not try to load a partially installed package.
const stagingDirectory = path.join(
  path.dirname(path.dirname(destinationDirectory)),
  `.codex-plan-install-${process.pid}`,
)

try {
  await rm(stagingDirectory, { recursive: true, force: true })
  await mkdir(stagingDirectory, { recursive: true })

  await cp(path.join(sourceDirectory, "dist"), path.join(stagingDirectory, "dist"), {
    recursive: true,
  })

  const manifest = JSON.parse(await readFile(path.join(sourceDirectory, "package.json"), "utf8"))
  const installedManifest = {
    name: manifest.name,
    version: manifest.version,
    private: true,
    type: manifest.type,
    exports: manifest.exports,
  }

  await writeFile(
    path.join(stagingDirectory, "package.json"),
    `${JSON.stringify(installedManifest, null, 2)}\n`,
  )
  await cp(path.join(sourceDirectory, "README.md"), path.join(stagingDirectory, "README.md"))

  // OpenCode provides `@opencode/plugin` (and its peers) to local plugins, so
  // the installed package intentionally has no node_modules of its own.
  await rm(destinationDirectory, { recursive: true, force: true })
  await mkdir(path.dirname(destinationDirectory), { recursive: true })
  await rename(stagingDirectory, destinationDirectory)
} catch (error) {
  await rm(stagingDirectory, { recursive: true, force: true })
  console.error(error.message)
  process.exit(1)
}

console.log(`Installed Codex-Plan to ${destinationDirectory}`)
console.log("Reload OpenCode with /reload to load the plugin.")
