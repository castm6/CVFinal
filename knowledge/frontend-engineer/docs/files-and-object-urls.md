# File input and object URLs

Source: <https://developer.mozilla.org/en/docs/Using_files_from_web_applications>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `<input type="file" accept="image/*">`; selected files are in `files`.
- Check `file.type` in code too.
- Every `URL.createObjectURL()` call makes a new URL. Revoke it when no longer needed, not while the element still needs it.
