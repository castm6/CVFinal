# 4. Deploying on Netlify (required, static site)

No server code or functions are needed.

## Layout [Design]
```
netlify.toml
public/
  index.html
  app.js
  worker.js
  db.js
  sw.js
  vendor/opencv-4.13.0/opencv.js   (+ .wasm if the build has a separate one)
```
Self-host a pinned copy rather than hotlinking docs.opencv.org: the version stays fixed and the app doesn't depend on a docs server.

## File size
- A [third-party article](https://www.dynamsoft.com/codepool/web-document-scanner-with-opencvjs.html) says the 4.13.0 OpenCV.js Wasm build is **about 11 MB**. **[Verify]** This was not measured.
- A [Netlify forum reply (May 2025)](https://answers.netlify.com/t/what-is-the-maximum-allowed-object-size/145182) recommends deploy files of **no more than 10 MB**. This is a forum recommendation; no official hard per-file limit was found, and that does not prove none exists.
- So the file may exceed the recommendation. **Do a test deploy early.** If it fails, make a smaller [custom build](https://docs.opencv.org/4.x/d4/da1/tutorial_js_setup.html) with only the needed functions or with a separate `.wasm` (`--disable_single_file`), and recheck each file's size.
- [Design] Show a loading state; the first visit downloads the whole file. [Verify] Check compression in the `Content-Encoding` response header. Netlify controls that header.

## MIME types
`instantiateStreaming` and `compileStreaming` reject with `TypeError` unless the response `Content-Type` is `application/wasm`, with no extra parameters. The response must also be OK and same-origin or CORS-allowed.
Source: [W3C WebAssembly Web API](https://www.w3.org/TR/2026/CRD-wasm-web-api-2-20260921/)

This matters only if the build fetches a separate `.wasm`. **[Verify]** Netlify is expected to infer types from `.js` and `.wasm` extensions, but no official page confirming this was found. Check after deploy.

## Caching
- Netlify's default for static files is `Cache-Control: public, max-age=0, must-revalidate` for browsers, with long caching on its CDN.
- A new deploy invalidates the CDN cache.

Source: [Netlify caching overview](https://docs.netlify.com/build/caching/caching-overview)

Headers go in `netlify.toml` or a `_headers` file in the publish directory. They apply to static files Netlify serves itself.
Source: [Netlify custom headers](https://docs.netlify.com/manage/routing/headers/)

```toml
[build]
  publish = "public"

# Only for the versioned folder
[[headers]]
  for = "/vendor/opencv-4.13.0/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```
[Design] `immutable` is safe only if the URL changes whenever the file changes. A new deploy does **not** clear browser caches, so put a new version or custom build in a new folder. Leave HTML and app JavaScript on the default.

If a `.wasm` has the wrong type, add a rule for that exact path with `Content-Type = "application/wasm"`, then recheck. [Verify]

## Offline with a service worker
The class slides ask to test offline, so this is in scope. HTTP caching alone is not enough.
- Service workers need HTTPS or localhost. `install` can precache files with `cache.addAll()` in a versioned cache; if any request fails, installation fails. `fetch` can answer from the cache, and `activate` is where old caches are deleted. A new worker normally waits until pages using the old one are closed.
- Source: [MDN Using Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorker_API/Using_Service_Workers)
- [Design] Precache the HTML, CSS, scripts, Web Worker and `opencv.js` (and any `.wasm`). Change the cache name on every release, and keep `sw.js` on the default revalidating cache header.
- [Design] This is separate from IndexedDB: the cache holds the app, IndexedDB holds the user's data.
- [Verify] On the live site: load once, switch DevTools to offline, reload, and grade a sheet.

## After-deploy checklist
- [ ] `curl -I https://SITE.netlify.app/vendor/opencv-4.13.0/opencv.js` shows 200, a JavaScript type, and the cache header.
- [ ] Same check for any `.wasm`: type is exactly `application/wasm`.
- [ ] A missing file returns 404, not `index.html`.
- [ ] Worker reports ready in a fresh profile.
- [ ] Webcam works over HTTPS.
- [ ] Grade, save, refresh: the result is still there.
- [ ] Go offline and reload: the app opens and can grade.
- [ ] Reload and check caching in the DevTools Network panel.
