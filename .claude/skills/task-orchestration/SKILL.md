---
name: task-orchestration
description: "Break work into tasks with owners, dependencies, order, and a definition of done. Use when planning or tracking work."
---

# task-orchestration

Break work into tasks with owners, dependencies, order, and a definition of done.

## How
- Keep the plan in `docs/plan.md`: task id, owner, inputs, deliverable, dependencies, definition of done, status.
- Give each task exactly one owner, taken from the ownership table in `docs/expert-roster.md`.
- Run tasks in parallel only when neither needs the other's output and they edit different files. Otherwise order them.
- Mark a task done only after its evidence has been read and its independent check has passed.

## Done when
Every task has one owner, a testable definition of done, and a status that matches the evidence.
