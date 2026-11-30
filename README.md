# 适用于 OpenCode 的 Codex-Plan

这个本地 OpenCode 2.x 插件新增了一个名为 **Codex-Plan** 的主代理。它将提供的 Codex Plan Mode 提示词适配到 OpenCode，通过 OpenCode 内置的提问工具提出规划问题，并在完成的计划包含插件的隐藏 Markdown 标记时显示完成对话框。它在规划期间不会修改项目文件。

## 安装

任选以下方式构建并安装插件：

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

这些命令会在首次运行时安装构建依赖，编译本项目中的 TypeScript 源码，然后仅将 `dist/` 和 `package.json` 复制到目标目录。`@opencode/plugin` 由 OpenCode 自身提供，因此安装后的插件没有自己的 `node_modules`。项目目录必须已存在，默认使用当前工作目录。也可以通过 `--dir <directory>` 传入，或直接运行脚本：

```bash
node C:\path\to\oc-codex-plan\install.mjs project D:\path\to\project --force
node C:\path\to\oc-codex-plan\install.mjs global
```

传入 `--force` 可覆盖现有安装。`npm run` 会把 `--force` 当作自身选项消费掉，而不会转发给脚本，因此脚本也会读取 `npm_config_force`；`reinstall:*` 脚本完全避开了这个问题。全局安装会在设置了 `XDG_CONFIG_HOME` 时遵循该变量。安装完成后，使用 `/reload` 重新加载 OpenCode。

## 使用

在描述要规划的工作之前，先从代理选择器中选择 **Codex-Plan**。它会使用只读命令调查相关上下文，在仍有未决事项时提出后续问题，然后输出完成的计划并停止。切换到 **Build** 会离开规划模式，以便实施该计划；再次选择 **Codex-Plan** 即可修订计划。

## 验证

- 确认 **Codex-Plan** 在代理选择器中列为主代理。
- 给它一个包含未决事项的规划请求；确认它通过内置提问界面提问。
- 完成一份可供决策的计划；确认原始 Markdown 引用标记在渲染后的 Markdown 中隐藏，并且对话框提供 **Implement**、**Revise** 和 **Stop** 后续操作。
- OpenCode 会发现项目级或全局插件目录；`/reload` 会刷新它。构建出 `dist/gui-experimental.cjs` 包后，桌面端会增加完成对话框。终端 UI 通过 TUI 插件部分加载其对话框。

## 检查

在 `codex-plan/` 目录下：

```powershell
npm run check
```

服务器和 TUI 使用 TypeScript 编写并编译到 `dist/`；OpenCode 加载这些 JavaScript 文件。桌面 GUI 使用 TypeScript 编写，并由 Vite 打包为 `dist/gui-experimental.cjs`。
