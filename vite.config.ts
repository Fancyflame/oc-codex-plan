import { defineConfig } from "vite"
import { gui } from "@opencode/plugin/gui/vite"
import type { UserConfig } from "vite"

const config: UserConfig = defineConfig({
  plugins: [gui({ entry: "src/gui.ts" })],
  build: { minify: false },
})

export default config
