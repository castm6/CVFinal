# Linear memory

Source: <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/Definitions/memory>
Source: <https://web.dev/articles/webassembly-memory-debugging>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Memory is measured in 64 KiB pages with an initial and optional maximum size.
- `memory.grow` adds pages. Growth beyond the maximum fails.
- Growth invalidates earlier `ArrayBuffer` views, so do not keep views across calls.
- Undeleted Embind objects make the heap keep growing.

## For this project [Design]
- The fetched memory page described the return value of `memory.grow` imprecisely. The JavaScript `Memory.grow()` example here shows it returning the previous page count.
