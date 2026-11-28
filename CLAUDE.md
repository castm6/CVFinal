# CVFinal: Smart Document Scanner

Upload or photograph a page, find its edges, flatten it, make a black-and-white scan, and keep it in a local library.

## Fixed decision
Everything runs in the browser and is deployed on Netlify as a static site: no servers, no API keys. OpenCV.js does the computer vision, WebAssembly makes it fast and runs in a Web Worker, and IndexedDB keeps the scan library.

## The team
Agents are in `.claude/agents/`, skills in `.claude/skills/`. Skills and ownership are in `docs/expert-roster.md`; research is in `docs/`.

| Agent | Job |
|---|---|
| `orchestrator` | Runs the team: breaks work into tasks, assigns owners, enforces handoffs, and accepts work only with evidence. |
| `meta-agent` | Designs and maintains the other agents' prompts, skills, and boundaries, and fixes gaps or overlaps between them. |
| `opencv-js-expert` | Builds and tunes the scan pipeline: edge detection, corner finding, perspective warp, and black-and-white cleanup. |
| `webassembly-expert` | Makes OpenCV.js load and run quickly and safely in a Web Worker, with readiness, memory cleanup, and crash recovery. |
| `indexeddb-expert` | Builds the scan library, settings, and history so data survives refreshes and upgrades and storage errors are handled. |
| `ux-designer-apple-hig` | Designs the capture, adjust, save, and library flows, including every empty, loading, and error state, guided by Apple's Human Interface Guidelines. |
| `ui-designer-apple-liquid-glass` | Turns Wren's flows into a Liquid Glass-inspired visual system and components that stay readable and fast on the web. |
| `frontend-engineer` | Builds the app shell, upload and webcam input, corner editor, and library screens, and connects them to the worker and database. |
| `qa-test-engineer` | Independently tests scan quality, storage, memory, hangs, accessibility, and the live site, and reports failures with steps to reproduce. |
| `netlify-deploy-expert` | Ships the static site with correct file layout, headers, and caching, then verifies the live deployment. |

Each agent has a name, model, and personality: see `docs/agent-brains.md`.

## How the team works
- **The orchestrator runs experts in parallel** when their tasks are independent and touch different files. Dependent tasks run in order.
- **Agents hand work to each other through the orchestrator.** An expert returns its report to the orchestrator, which checks it and briefs the next expert. Experts do not call or message each other.
- Only the orchestrator has the `Agent` tool.
- Every handoff states what changed, what was checked with the real result, what was not tested, and what is needed next.
- Only the orchestrator commits or pushes, and only when the user asks.

## Knowledge
Each agent has `knowledge/<agent-name>/` with `docs/` (notes with source links) and `examples/`. Agents read all of it before answering and prefer it over memory. Run the examples with `node tests/knowledge/run.cjs`. The OpenCV.js scan pipeline example has only had a syntax check.

## Running it
Start the orchestrator as the main session:

```bash
claude --agent orchestrator
```

This also enforces the list of agents it may start. In an ordinary session the main assistant can still delegate to `orchestrator`, but that list is not enforced there.
