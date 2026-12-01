import assert from "node:assert/strict"
import test from "node:test"
import { hasCompletedPlan, onPlanReady } from "./completion.js"
import { agentID, completionMarker } from "./protocol.js"

function assistantMessage({ agent = agentID, finish = "stop", text = `# Plan\n\n${completionMarker}`, content = [{ type: "text", text }] }: {
  agent?: string
  finish?: string
  text?: string
  content?: Array<{ type: string; text?: string }>
} = {}) {
  return { type: "assistant", agent, finish, content }
}

test("recognizes only a finished plan with the hidden marker as its final content", () => {
  assert.equal(hasCompletedPlan(assistantMessage()), true)
  assert.equal(hasCompletedPlan(assistantMessage({ text: `# Plan\n\n${completionMarker}\n` })), true)
  assert.equal(hasCompletedPlan(assistantMessage({ text: `# Plan\n\n${completionMarker}\nMore` })), false)
  assert.equal(hasCompletedPlan(assistantMessage({ agent: "build" })), false)
  assert.equal(hasCompletedPlan(assistantMessage({ finish: "tool-calls" })), false)
  assert.equal(hasCompletedPlan(assistantMessage({
    content: [{ type: "text", text: `# Plan\n\n${completionMarker}` }, { type: "tool" }],
  })), false)
})

test("announces only a completed Codex-Plan run for the active session", async () => {
  const listeners = new Map()
  const candidates = new Map()
  const calls: unknown[] = []
  let activeSession: string | undefined = "session-1"
  const data = {
    on(type: string, listener: (event: any) => void) {
      listeners.set(type, listener)
      return () => listeners.delete(type)
    },
  }
  const cleanup = onPlanReady({
    data,
    client: () => ({
      session: {
        message: {
          async get(input) {
            calls.push(input)
            return assistantMessage()
          },
        },
      },
    }),
    activeSession: () => activeSession,
    show: () => calls.push("show"),
  })
  const emit = (type: string, sessionID: string, extra: Record<string, unknown> = {}) => {
    listeners.get(type)?.({ data: { sessionID, ...extra } })
  }

  emit("session.step.started", "session-1", { assistantMessageID: "message-1", agent: agentID })
  emit("session.execution.succeeded", "session-1")
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(calls, [{ sessionID: "session-1", messageID: "message-1" }, "show"])

  calls.length = 0
  emit("session.step.started", "session-2", { assistantMessageID: "message-2", agent: agentID })
  emit("session.execution.succeeded", "session-2")
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(calls, [])

  emit("session.step.started", "session-1", { assistantMessageID: "message-3", agent: agentID })
  emit("session.execution.interrupted", "session-1")
  emit("session.execution.succeeded", "session-1")
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(calls, [])

  activeSession = undefined
  emit("session.step.started", "session-1", { assistantMessageID: "message-4", agent: agentID })
  emit("session.execution.succeeded", "session-1")
  cleanup()
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(calls, [])
  assert.equal(listeners.size, 0)
})
