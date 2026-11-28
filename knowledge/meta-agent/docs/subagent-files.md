# Subagent file format

Source: <https://code.claude.com/docs/en/sub-agents>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Files are Markdown with YAML frontmatter. Only `name` and `description` are required; unknown fields are silently ignored.
- Useful fields: `tools`, `disallowedTools`, `model`, `skills`, `maxTurns`, `permissionMode`, `memory`, `effort`, `color`.
- `model` accepts `sonnet`, `opus`, `haiku`, `fable`, a full model ID, or `inherit`.
- Model order: the per-call `model` parameter, then frontmatter, then `CLAUDE_CODE_SUBAGENT_MODEL`, then the main model. `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` can force the environment value.
- `skills` injects each listed skill's full content at startup (up to 32). It does not restrict which skills can be invoked.
- A skill with `disable-model-invocation: true` cannot be preloaded. Missing skills are skipped with a debug-log warning.
- Keep descriptions short and distinct; they drive delegation.

## For this project [Design]
- Because missing skills fail quietly, check references with a script.
