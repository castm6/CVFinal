# Handoff log

Records each handoff and whether experts ran as separate agents.

## 2026-11-28: orchestrator, planning only
**Separate expert agents run: none.** The orchestrator's session had only Read, Write, Edit, Glob, Grep, and Bash. `.claude/agents/orchestrator.md` lists an `Agent` tool, but it was not provided. No expert's work was simulated, and no app code was written.

- **Done:** [plan.md](plan.md), [contracts.md](contracts.md), this log.
- **Checked:**
  - `node tests/knowledge/run.cjs` exited 0 with no FAIL lines. `02-grade-pipeline.js` was SYNTAX-ONLY, two files PARSE-ONLY (TOML and JSON), and some NOT-CODE. These test knowledge examples, not the app.
  - The main session's load probe, run again: exit 0, 757 ms, `isPromise: false`, `hasThen: true`, no listed names missing.
  - A throwaway contract probe in the session scratch directory: results are in contracts section 0.
- **Not tested:** the app does not exist. The contracts, including the layout source block, have not been run or independently reviewed.
- **Conflict noted:** `knowledge/orchestrator/docs/delegation-and-parallel-work.md` says subagents can start subagents by default, up to three layers. This session had no `Agent` tool. The cause is unknown (how this session was launched was not inspected).
- **Needs:** the main session starts wave 1 (T1 to T6) from the briefs in the plan and relays each handoff. Add an entry here for each one, naming who actually did the work.

## 2026-11-28: orchestrator run, cut off
The orchestrator ran as a **separate agent** and wrote `plan.md`, `contracts.md` and the first log entry above. The run ended with a usage-limit error. The error report said it had switched to Sonnet 5.5, although its file asks for `opus`.

## 2026-11-28 evening: build, single-session fallback
**Experts did not run as separate agents.** To fit the usage limit, the main session built the app itself, using the roles' contracts and knowledge notes as guidance. It did not reread every agent file in full for each role. The "handoffs" below are role sections of one session's work, not messages between agents, and nothing was independently reviewed.

| Order | Role followed | Produced | Checked with | Handed on |
|---|---|---|---|---|
| 1 | webassembly-expert | pinned `opencv.js` | load probe in a worker | build facts to contracts |
| 2 | opencv-js-expert | `public/vision/` | `tests/vision.test.cjs`; one failure fixed | `analyze()` result |
| 3 | webassembly-expert | `worker.js`, `worker-client.js` | timeout, retry checks in app test | grading client |
| 4 | indexeddb-expert | `db.js` | persistence, export, reset, error checks | storage API |
| 5 | ux and ui designers | flows, styles, design notes | screenshots | screens and states |
| 6 | frontend-engineer | app, sheet, pages, `sw.js` | `tests/app.test.cjs` | working app |
| 7 | netlify-deploy-expert | `netlify.toml`, `release.md` | TOML parses; **no deploy** | deploy steps |
| 8 | qa-test-engineer | tests, `test-report.md` | see report; **not independent** | open items to the student |

## 2026-12-04: fix after the first real photo
Done by the main session alone (no separate agents), roles: opencv-js-expert and qa-test-engineer. See the update in test-report.md. Release note: `CACHE` in `public/sw.js` bumped to v2.
