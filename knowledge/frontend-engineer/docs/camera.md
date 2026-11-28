# Webcam capture

Source: <https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Needs a secure context (HTTPS or localhost); otherwise `navigator.mediaDevices` is undefined.
- Handle `NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`.
- The promise may never settle if the prompt is ignored.
- Stop each track to release the camera.
