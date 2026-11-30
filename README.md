# Codex-Plan for OpenCode

This local OpenCode 2.x plugin adds a primary agent named **Codex-Plan**. It adapts the supplied Codex Plan Mode prompt for OpenCode, asks planning questions with OpenCode's built-in question tool, and shows a completion dialog when a finished plan includes the plugin's hidden Markdown marker. It does not modify project files while planning.

## Install

The plugin source is in `codex-plan/`. From the project root, run one of:

```powershell
npm --prefix .\codex-plan run install:project
npm --prefix .\codex-plan run install:global
```

`install:project` installs into the current working directory's `.opencode/plugins/codex-plan`.
`install:global` installs into `~/.config/opencode/plugins/codex-plan`. Both commands compile the TypeScript sources first and install production dependencies. They stop if the destination already exists; remove or rename that destination before reinstalling. After installation, reload OpenCode with `/reload`.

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
