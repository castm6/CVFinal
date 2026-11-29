# Release to Netlify
1. In Netlify: **Add new project**, **Import an existing project**, GitHub, pick `CVFinal`, branch `main`.
2. Leave the build command empty. Publish directory: `public` (also set in `netlify.toml`). Deploy.

## After the first deploy (not yet done)
- [ ] The site loads and shows "Grader ready."
- [ ] `/vendor/opencv-4.13.0/opencv.js` returns 200 with the `immutable` cache header (DevTools, Network).
- [ ] A missing URL returns 404.
- [ ] Create a key, grade a real photo, save, refresh: still there.
- [ ] Switch DevTools to offline and reload.
- [ ] Camera works over HTTPS.

`opencv.js` is 10,964,323 bytes. A Netlify forum reply recommends files of 10 MB or less; no official limit was found. If the upload fails, see [04-netlify-deployment.md](04-netlify-deployment.md).

## Updating and rollback
Whenever a file in `public/` changes after a release, bump `CACHE` in `public/sw.js` (v1 to v2). Users get it after closing all tabs of the app. To roll back, publish an earlier deploy from the Deploys page; if the cache name had changed, redeploy the old files with a new, higher cache name.
