---
name: blob-and-quota
description: "Store image Blobs, release object URLs, estimate usage, request persistence, and handle quota errors. Use when storing or showing images."
---

# blob-and-quota

Store image Blobs, release object URLs, estimate usage, request persistence, and handle quota errors.

## How
- Store Blobs, not base64 strings.
- Revoke every object URL when it is no longer displayed.
- Show `navigator.storage.estimate()` results as approximate and request persistence after the first save.
- On `QuotaExceededError`, keep the unsaved result on screen and offer delete or download.

## Done when
A Blob read back after reload matches what was saved, and a quota failure shows a usable message.
