# Skill file format

Source: <https://code.claude.com/docs/en/skills>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Project skills live at `.claude/skills/<name>/SKILL.md`.
- `description` is strongly recommended; put the main use case first. Description plus `when_to_use` is cut at 1,536 characters in listings.
- Keep `SKILL.md` under 500 lines and move long material to supporting files that it links to.
- `disable-model-invocation: true` suits actions with side effects that only a person should start.
- `claude plugin validate <dir>` checks frontmatter parsing.
