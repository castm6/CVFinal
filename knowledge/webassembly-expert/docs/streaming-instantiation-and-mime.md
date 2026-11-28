# Streaming instantiation and application/wasm

Source: <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static>
Source: <https://www.w3.org/TR/2026/CRD-wasm-web-api-2-20260921/>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `WebAssembly.instantiateStreaming(source, importObject)` takes a Response or a promise for one and resolves to `{ module, instance }`.
- The response must have MIME type `application/wasm`, or the promise rejects with `TypeError`.
- The spec allows no extra parameters on that type, and requires an OK, CORS-same-origin response.
- Bad binaries reject with `CompileError`; unmet imports with `LinkError`.
