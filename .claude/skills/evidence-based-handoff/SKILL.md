---
name: evidence-based-handoff
description: "Hand off with what changed, how it was checked, and what is still untested; honor the [Design] and [Verify] labels in docs/. Use when finishing or passing on any task."
---

# evidence-based-handoff

Hand off with what changed, how it was checked, and what is still untested; honor the [Design] and [Verify] labels in docs/.

## How
- Return this to the orchestrator: **Done** (files changed), **Checked** (command or steps, and the actual result), **Not tested**, **Needs** (next owner and what they need).
- Never report a check that was not run.
- Keep the labels used in `docs/`: unlabeled means sourced, `[Design]` is a recommendation, `[Verify]` is unconfirmed. Remove `[Verify]` only with evidence.
- Do not hand work straight to another expert. All handoffs go through the orchestrator.

## Done when
Another agent could repeat the check from the report alone.
