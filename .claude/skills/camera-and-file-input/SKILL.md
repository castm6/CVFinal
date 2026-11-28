---
name: camera-and-file-input
description: "Handle upload, webcam permission, orientation, unsupported files, and stopping the camera. Use when accepting images."
---

# camera-and-file-input

Handle upload, webcam permission, orientation, unsupported files, and stopping the camera.

## How
- Accept uploads and webcam capture; upload must work without camera permission.
- Check for `getUserMedia` support and handle denial, missing camera, and a busy camera.
- Stop all tracks when leaving capture.
- Reject unreadable or unsupported files with a clear message and cap the working image size.

## Done when
Allow, deny, no-camera, and bad-file paths were exercised.
