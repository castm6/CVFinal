# Delegating and running in parallel

Source: <https://code.claude.com/docs/en/sub-agents>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- A non-fork subagent starts with fresh context plus the prompt it is given; it does not see the conversation.
- Background subagents run concurrently. The default limit is 20 running at once (`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`).
- Results return to the caller's conversation, so many long reports use a lot of context.
- Subagents can start subagents by default, up to three layers below the main conversation.
- Omitting `Agent` from a subagent's `tools` stops it from starting others.

## For this project [Design]
- Put goal, inputs, allowed files, contract, and definition of done in every brief.
- Ask for short reports.
