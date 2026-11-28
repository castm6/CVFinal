---
name: agent-design
description: "Write agent prompts with a clear role, tools, boundaries, inputs, and outputs. Use when creating or changing an agent or skill file."
---

# agent-design

Write agent prompts with a clear role, tools, boundaries, inputs, and outputs.

## How
- Agent files live in `.claude/agents/<name>.md`; skills in `.claude/skills/<name>/SKILL.md`.
- Write a specific `description`: it decides when the agent is chosen.
- Grant the fewest tools that let the agent do its job. Only the orchestrator gets `Agent`.
- List preloaded skills under `skills:` (32 at most). A skill with `disable-model-invocation: true` cannot be preloaded.
- After a change, update `docs/expert-roster.md` and check that every listed skill exists.

## Done when
Files parse, names match, every skill reference resolves, and no two agents own the same deliverable.
