"use strict";
Object.defineProperties(exports, { __esModule: { value: true }, [Symbol.toStringTag]: { value: "Module" } });
const solidJs = require("solid-js");
const gui$1 = require("@opencode/plugin/gui");
const agentID = "codex-plan";
const modeName = "Codex-Plan";
const completionMarker = "[codex-plan-complete]: #codex-plan-complete";
const completionTitle = "✅ Plan ready";
const completionMessage = [
  "Choose what to do next:",
  "",
  "🚀 Implement — Switch to Build and ask it to implement the plan.",
  `✏️ Revise — Stay in ${modeName} and describe what to change.`,
  "🛑 Stop — Close this prompt. No further action is needed."
].join("\n");
function hasCompletedPlan(message) {
  if (message.type !== "assistant" || message.agent !== agentID || message.finish !== "stop") return false;
  if (message.content.some((part) => part.type === "tool")) return false;
  const text = message.content.filter((part) => part.type === "text").map((part) => part.text).join("").trimEnd();
  return text.endsWith(`

${completionMarker}`) || text.endsWith(`\r
\r
${completionMarker}`);
}
function onPlanReady({ data, client, activeSession, show }) {
  const candidates = /* @__PURE__ */ new Map();
  let disposed = false;
  const clear = (event) => candidates.delete(event.data.sessionID);
  const unsubscribe = [
    data.on("session.execution.started", (event) => clear(event)),
    data.on("session.step.started", (event) => {
      const { sessionID, assistantMessageID, agent } = event.data;
      if (agent === agentID) candidates.set(sessionID, assistantMessageID);
      else candidates.delete(sessionID);
    }),
    data.on("session.step.failed", (event) => clear(event)),
    data.on("session.execution.failed", (event) => clear(event)),
    data.on("session.execution.interrupted", (event) => clear(event)),
    data.on("session.execution.succeeded", (event) => {
      const { sessionID } = event.data;
      const messageID = candidates.get(sessionID);
      candidates.delete(sessionID);
      if (!messageID || activeSession() !== sessionID) return;
      void client().session.message.get({ sessionID, messageID }).then((message) => {
        if (!disposed && activeSession() === sessionID && isAssistantMessage(message) && hasCompletedPlan(message)) show();
      }).catch((error) => {
        if (!disposed) console.warn("[codex-plan] Could not show the plan completion prompt", error);
      });
    })
  ];
  return () => {
    disposed = true;
    unsubscribe.forEach((stop) => stop());
    candidates.clear();
  };
}
function isAssistantMessage(value) {
  return typeof value === "object" && value !== null && "content" in value && Array.isArray(value.content);
}
const gui = gui$1.Plugin.define({
  i18n: { en: { title: "Codex-Plan" } },
  setup(ctx) {
    gui$1.createKeyed(
      () => ctx.servers.get("sidecar")?.data,
      (data) => solidJs.onCleanup(onPlanReady({
        data,
        client: () => ctx.client,
        activeSession: () => {
          const session = ctx.sessions.current();
          return session?.server.id === "sidecar" ? session.id : void 0;
        },
        show: () => void ctx.dialogs.alert({ title: completionTitle, description: completionMessage })
      }))
    );
  }
});
exports.default = gui;
