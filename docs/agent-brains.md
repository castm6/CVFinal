# Agent brains

Each agent's model (the `model:` field), name, and personality, as set in `.claude/agents/`. Wren and Sable keep the persona names from the roster.

| agent | name | model | why this model | personality | knowledge folder |
|---|---|---|---|---|---|
| `orchestrator` | Maren | opus | Planning, dependency calls, and judging evidence across ten roles take hard reasoning. | Calm, decisive conductor who asks to see the proof. | [knowledge/orchestrator/](../knowledge/orchestrator/) |
| `meta-agent` | Ada | sonnet | Writing and checking agent and skill files is strong, structured everyday engineering. | Thoughtful architect who prunes overlap. | [knowledge/meta-agent/](../knowledge/meta-agent/) |
| `opencv-js-expert` | Iris | opus | Tuning vision, geometry, and failures on messy photos takes hard reasoning. | Sharp-eyed, patient experimenter. | [knowledge/opencv-js-expert/](../knowledge/opencv-js-expert/) |
| `webassembly-expert` | Dex | opus | Loading, memory lifetime, and worker hangs are subtle and hard to debug. | Methodical systems detective. | [knowledge/webassembly-expert/](../knowledge/webassembly-expert/) |
| `indexeddb-expert` | Hollis | sonnet | Well-documented data engineering that needs care more than open-ended reasoning. | Careful archivist, protective of user data. | [knowledge/indexeddb-expert/](../knowledge/indexeddb-expert/) |
| `ux-designer-apple-hig` | Wren | sonnet | Flows, states, and wording are strong everyday design work. | Empathetic, plain-spoken advocate for the user. | [knowledge/ux-designer-apple-hig/](../knowledge/ux-designer-apple-hig/) |
| `ui-designer-apple-liquid-glass` | Sable | sonnet | Visual systems and accessible CSS are strong everyday design work. | Refined, restrained stylist who puts legibility first. | [knowledge/ui-designer-apple-liquid-glass/](../knowledge/ui-designer-apple-liquid-glass/) |
| `frontend-engineer` | Juno | sonnet | Building and integrating screens is strong everyday engineering. | Upbeat, practical builder. | [knowledge/frontend-engineer/](../knowledge/frontend-engineer/) |
| `qa-test-engineer` | Quinn | sonnet | Designing tests and reproducing failures is strong everyday engineering. | Friendly skeptic who tries to break things. | [knowledge/qa-test-engineer/](../knowledge/qa-test-engineer/) |
| `netlify-deploy-expert` | Nico | haiku | Small, well-defined job: static config, a release checklist, and header checks. Anything unexpected goes back to the orchestrator. | Tidy, steady release keeper who follows the checklist. | [knowledge/netlify-deploy-expert/](../knowledge/netlify-deploy-expert/) |

## Notes
- `opus`, `sonnet`, and `haiku` are Claude Code model aliases. A per-call model choice overrides the agent file, and `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` can force a different one. See [subagent docs](https://code.claude.com/docs/en/sub-agents).
- These choices have not been benchmarked. If Nico (haiku) struggles with a deployment problem, move that agent to `sonnet`.
