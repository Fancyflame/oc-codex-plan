export const agentID = "codex-plan";
export const modeName = "Codex-Plan";
// An unused Markdown link reference definition is invisible in rendered Markdown.
// Keep it in the raw message so the popup can recognize the final plan.
export const completionMarker = "[codex-plan-complete]: #codex-plan-complete";
export const completionTitle = "✅ Plan ready";
export const completionMessage = [
    "Choose what to do next:",
    "",
    "🚀 Implement — Switch to Build and ask it to implement the plan.",
    `✏️ Revise — Stay in ${modeName} and describe what to change.`,
    "🛑 Stop — Close this prompt. No further action is needed.",
].join("\n");
export const completionToastMessage = `Switch to Build to implement, stay in ${modeName} to revise, or stop here.`;
