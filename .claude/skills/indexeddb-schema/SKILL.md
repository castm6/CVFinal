---
name: indexeddb-schema
description: "Design stores, indexes, versions, and migrations. Use when creating or changing stored data."
---

# indexeddb-schema

Design stores, indexes, versions, and migrations.

## How
- Change stores and indexes only inside `onupgradeneeded`.
- Use whole-number versions and step through them with `if (oldVersion < N)`.
- Never delete or recreate a store without migrating its data.
- Test a fresh install and an upgrade from each earlier version with data in it.

## Done when
Existing records survive the upgrade.
