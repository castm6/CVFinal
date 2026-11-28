# What WebAssembly is: modules and instances

Source: <https://webassembly.org/>
Source: <https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Concepts>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- A compact binary compile target that aims for native speed and runs sandboxed under web security rules.
- A Module is compiled, stateless code that can be sent to workers with `postMessage`.
- An Instance is a Module plus its memory, tables, and imports.
- JavaScript controls loading and calls exported functions. Wasm reaches web APIs through JavaScript.
