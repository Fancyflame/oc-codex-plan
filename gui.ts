import { onCleanup } from "solid-js"
import { createKeyed, Plugin } from "@opencode/plugin/gui"
import { onPlanReady, type PlanReadyOptions } from "./completion.js"
import { completionTitle, completionMessage } from "./protocol.js"

export default Plugin.define({
  i18n: { en: { title: "Codex-Plan" } },
  setup(ctx) {
    createKeyed(
      () => ctx.servers.get("sidecar")?.data,
      (data) => onCleanup(onPlanReady({
        data: data as PlanReadyOptions["data"],
        client: () => ctx.client,
        activeSession: () => {
          const session = ctx.sessions.current()
          return session?.server.id === "sidecar" ? session.id : undefined
        },
        show: () => void ctx.dialogs.alert({ title: completionTitle, description: completionMessage }),
      })),
    )
  },
})
