# Running as the main session agent

Source: <https://code.claude.com/docs/en/sub-agents>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `claude --agent <name>` makes the main session use that agent's prompt, tools, and model.
- The `agent` key in `.claude/settings.json` sets a project default; the command-line flag overrides it.
- `Agent(a, b)` in `tools` limits which agents can be started only when the agent runs as the main thread. Inside a subagent the list is ignored.
- Unless the agent's prompt is empty, it replaces the default Claude Code system prompt.
