import { Plugin } from "@opencode/plugin";
import { agentID, modeName } from "./protocol.js";
import { planningPrompt } from "./prompt.js";

export default Plugin.define({
    id: "codex-plan",
    async setup(ctx) {
        await ctx.agent.transform((editor) => {
            editor.update(agentID, (agent) => {
                agent.name = modeName as typeof agent.name;
                agent.description =
                    "Explore and clarify requirements, then write a plan and stop.";
                agent.mode = "primary";
                agent.color = "#e8e2ff";
                agent.system = planningPrompt;
            });
        });
    },
});
