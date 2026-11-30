# Codex-Plan for OpenCode

This local OpenCode 2.x plugin adds a primary agent named **Codex-Plan**. It adapts the supplied Codex Plan Mode prompt for OpenCode, asks planning questions with OpenCode's built-in question tool, and shows a completion dialog when a finished plan includes the plugin's hidden Markdown marker. It does not modify project files while planning.

## Install

Build and install the plugin with one of:

```bash
# 安装到当前目录
npm run install:project

# 安装到指定工程目录
npm run install:project -- D:\path\to\project

# 安装到全局
npm run install:global

# 覆盖安装到指定工程目录
npm run reinstall:project -- D:\path\to\project

# 覆盖安装到全局
npm run reinstall:global
```

These commands install build dependencies on first run, compile the TypeScript sources in this project, then copy only `dist/` and `package.json` into the destination. OpenCode provides `@opencode/plugin` itself, so the installed plugin has no `node_modules` of its own. The project directory must already exist; it defaults to the current working directory. It can also be passed as `--dir <directory>` or by running the script directly:

```bash
node C:\path\to\oc-codex-plan\install.mjs project D:\path\to\project --force
node C:\path\to\oc-codex-plan\install.mjs global
```

Pass `--force` to replace an existing installation. `npm run` consumes `--force` as its own option instead of forwarding it, so the script also reads `npm_config_force`; the `reinstall:*` scripts avoid this issue entirely. Global installs honor `XDG_CONFIG_HOME` when it is set. After installation, reload OpenCode with `/reload`.

## Use

Select **Codex-Plan** from the agent picker before describing the work to plan. It investigates relevant context using read-only commands, asks follow-up questions when decisions remain open, then outputs the completed plan and stops. Switching to **Build** leaves plan mode so the plan can be implemented; select **Codex-Plan** again to revise it.

## Verify

- Confirm **Codex-Plan** is listed as a primary agent in the agent picker.
- Give it a planning request with an unresolved decision; confirm that it asks through the built-in question UI.
- Complete a decision-ready plan; confirm the raw Markdown reference marker is hidden in rendered Markdown and a dialog offers **Implement**, **Revise**, and **Stop** next steps.
- The project or global plugin directory is discovered by OpenCode; `/reload` refreshes it. Desktop adds the completion dialog when the `dist/gui-experimental.cjs` bundle is built. The terminal UI loads its dialog through the TUI plugin part.

## Checks

From `codex-plan/`:

```powershell
npm run check
```

The server and TUI are authored in TypeScript and compiled to `dist/`; OpenCode loads those JavaScript files. The desktop GUI is authored in TypeScript and bundled to `dist/gui-experimental.cjs` by Vite.
