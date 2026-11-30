import { spawnSync } from "node:child_process";
import { access, cp, mkdir, rm } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2];

if (mode !== "project" && mode !== "global") {
  console.error("Usage: npm run install:project | npm run install:global");
  process.exit(1);
}

const destinationDirectory = mode === "project"
  ? path.resolve(process.cwd(), ".opencode", "plugins", "codex-plan")
  : path.join(homedir(), ".config", "opencode", "plugins", "codex-plan");

try {
  await access(path.join(sourceDirectory, "node_modules"));
} catch {
  const dependencies = spawnSync("npm", ["ci"], {
    cwd: sourceDirectory,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (dependencies.status !== 0) {
    process.exit(dependencies.status ?? 1);
  }
}

const build = spawnSync("npm", ["run", "build"], {
  cwd: sourceDirectory,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

try {
  await access(destinationDirectory);
  console.error(`Install target already exists: ${destinationDirectory}`);
  process.exit(1);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

await mkdir(path.dirname(destinationDirectory), { recursive: true });
await mkdir(destinationDirectory);

try {
  await cp(path.join(sourceDirectory, "dist"), path.join(destinationDirectory, "dist"), {
    recursive: true,
  });
  await cp(path.join(sourceDirectory, "package.json"), path.join(destinationDirectory, "package.json"));
  await cp(path.join(sourceDirectory, "server.js"), path.join(destinationDirectory, "server.js"));

  const install = spawnSync("npm", ["install", "--omit=dev", "--no-audit", "--no-fund"], {
    cwd: destinationDirectory,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (install.status !== 0) {
    throw new Error(`Dependency installation failed with exit code ${install.status ?? 1}`);
  }
} catch (error) {
  await rm(destinationDirectory, { recursive: true, force: true });
  throw error;
}

console.log(`Installed Codex-Plan to ${destinationDirectory}`);
console.log("Reload OpenCode with /reload to load the plugin.");
