import { agentID, completionMarker } from "./protocol.js"

type MessagePart = { type: "text"; text: string } | { type: string; text?: string }
type AssistantMessage = { type: string; agent?: string; finish?: string; content: MessagePart[] }
type CompletionEvent = { data: { sessionID: string; assistantMessageID?: string; agent?: string } }
export type PlanReadyOptions = {
  data: { on(event: string, listener: (event: any) => void): () => void }
  client: () => { session: { message: { get(input: { sessionID: string; messageID: string }): Promise<unknown> } } }
  activeSession: () => string | undefined
  show: () => void
}

export function hasCompletedPlan(message: AssistantMessage): boolean {
  if (message.type !== "assistant" || message.agent !== agentID || message.finish !== "stop") return false
  if (message.content.some((part) => part.type === "tool")) return false

  const text = message.content
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("")
    .trimEnd()

  return text.endsWith(`\n\n${completionMarker}`) || text.endsWith(`\r\n\r\n${completionMarker}`)
}

// Scope the modal to the conversation the user is viewing. Consume only live
// steps so opening a session or loading the plugin cannot replay old plans.
export function onPlanReady({ data, client, activeSession, show }: PlanReadyOptions): () => void {
  const candidates = new Map<string, string | undefined>()
  let disposed = false
  const clear = (event: CompletionEvent) => candidates.delete(event.data.sessionID)

  const unsubscribe = [
    data.on("session.execution.started", (event: CompletionEvent) => clear(event)),
    data.on("session.step.started", (event: CompletionEvent) => {
      const { sessionID, assistantMessageID, agent } = event.data
      if (agent === agentID) candidates.set(sessionID, assistantMessageID)
      else candidates.delete(sessionID)
    }),
    data.on("session.step.failed", (event: CompletionEvent) => clear(event)),
    data.on("session.execution.failed", (event: CompletionEvent) => clear(event)),
    data.on("session.execution.interrupted", (event: CompletionEvent) => clear(event)),
    data.on("session.execution.succeeded", (event: CompletionEvent) => {
      const { sessionID } = event.data
      const messageID = candidates.get(sessionID)
      candidates.delete(sessionID)
      if (!messageID || activeSession() !== sessionID) return

      void client().session.message.get({ sessionID, messageID }).then((message) => {
        if (!disposed && activeSession() === sessionID && isAssistantMessage(message) && hasCompletedPlan(message)) show()
      }).catch((error) => {
        if (!disposed) console.warn("[codex-plan] Could not show the plan completion prompt", error)
      })
    }),
  ]

  return () => {
    disposed = true
    unsubscribe.forEach((stop) => stop())
    candidates.clear()
  }
}

function isAssistantMessage(value: unknown): value is AssistantMessage {
  return typeof value === "object" && value !== null && "content" in value && Array.isArray(value.content)
}
