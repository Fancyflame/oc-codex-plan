import { Plugin } from "@opencode/plugin/tui"
import { onPlanReady } from "./completion.js"
import { completionMessage, completionTitle, } from "./protocol.js"

export default Plugin.define({
  id: "codex-plan",
  setup(ctx) {
    return onPlanReady({
      data: ctx.data,
      client: () => ctx.client,
      activeSession: () => {
        const route = ctx.ui.router.current()
        return route.type === "session" ? route.sessionID : undefined
      },
      show: () => ctx.ui.toast.show({
        title: completionTitle,
        message: completionMessage,
        variant: "success",
        duration: 15000,
      }),
    })
  },
})
