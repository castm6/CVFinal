---
name: interface-contracts
description: "Agree on module APIs, worker messages, and data shapes before building; record changes. Use when two modules or agents must exchange data."
---

# interface-contracts

Agree on module APIs, worker messages, and data shapes before building; record changes.

## How
- Record each contract in `docs/contracts.md` before building: function or message name, fields, types, units, errors, owner.
- State coordinate spaces explicitly: preview pixels, detection pixels, or full image pixels. Corners are ordered TL, TR, BR, BL.
- Worker messages carry `type` and `id`.
- To change a contract, report it to the orchestrator, who tells every consumer. Do not change it silently.

## Done when
Both sides were built against the written contract and an example message or call matches it.
