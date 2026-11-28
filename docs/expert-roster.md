# Expert roster: Bubble Sheet Grader

## Fixed decision
Everything runs in the browser and is deployed on Netlify as a static site: no servers, no API keys. OpenCV.js does the computer vision, WebAssembly makes it fast and runs in a Web Worker, and IndexedDB keeps answer keys and results.

Research context: [README.md](README.md). This file defines the team. The agents are in `.claude/agents/` and their skills in `.claude/skills/`.

## Agents (10)

| Key | Agent ID | Role | Why | One-line job |
|---|---|---|---|---|
| ORC | `orchestrator` | Orchestrator | Required | Runs the team: breaks work into tasks, assigns owners, enforces handoffs, and accepts work only with evidence. |
| META | `meta-agent` | Meta Agent | Requested | Designs and maintains the other agents' prompts, skills, and boundaries, and fixes gaps or overlaps between them. |
| CV | `opencv-js-expert` | OpenCV.js Expert | Required | Builds and tunes the grading pipeline: marker detection, perspective warp, lighting cleanup, and bubble scoring. |
| WASM | `webassembly-expert` | WebAssembly Expert | Required | Makes OpenCV.js load and run quickly and safely in a Web Worker, with readiness, memory cleanup, and crash recovery. |
| IDB | `indexeddb-expert` | IndexedDB Expert | Required | Stores answer keys, graded results, and settings so data survives refreshes and upgrades and storage errors are handled. |
| UX | `ux-designer-apple-hig` | Wren, UX Designer (Apple HIG) | Requested | Designs the answer key, capture, review, save, and results flows, including every empty, loading, and error state, guided by Apple's Human Interface Guidelines. |
| UI | `ui-designer-apple-liquid-glass` | Sable, UI Designer (Apple Liquid Glass) | Requested | Turns Wren's flows into a Liquid Glass-inspired visual system and components that stay readable and fast on the web. |
| FE | `frontend-engineer` | Frontend Engineer | Added | Builds the app shell, answer key and results screens, upload and webcam input, marker editor, and printable sheet, and connects them to the worker and database. |
| QA | `qa-test-engineer` | QA and Test Engineer | Added | Independently tests grading accuracy, storage, memory, hangs, accessibility, and the live site, and reports failures with steps to reproduce. |
| OPS | `netlify-deploy-expert` | Netlify Deploy Expert | Added | Ships the static site with correct file layout, headers, and caching, then verifies the live deployment. |

## Skills
A shared skill means one common definition. It does not mean shared ownership of a deliverable.

### Team and process

| Skill | Definition | Shared by |
|---|---|---|
| `task-orchestration` | Break work into tasks with owners, dependencies, order, and a definition of done. | ORC, META |
| `agent-design` | Write agent prompts with a clear role, tools, boundaries, inputs, and outputs. | META (only) |
| `interface-contracts` | Agree on module APIs, worker messages, and data shapes before building; record changes. | ORC, META, CV, WASM, IDB, FE |
| `evidence-based-handoff` | Hand off with what changed, how it was checked, and what is still untested; honor the [Design] and [Verify] labels in docs/. | ORC, META, CV, WASM, IDB, UX, UI, FE, QA, OPS |
| `static-browser-only` | Keep everything client-side on a static host: no servers, no API keys, and no uploading of user images. | ORC, META, CV, WASM, IDB, FE, QA, OPS |

### Vision and performance

| Skill | Definition | Shared by |
|---|---|---|
| `opencv-pipeline` | Find the sheet markers, even out lighting, score bubbles, and tune thresholds on real photos. | CV (only) |
| `perspective-geometry` | Order corners, map coordinates between image sizes, choose output size, and warp. | CV, FE |
| `mat-memory-safety` | Delete every Mat and MatVector on all code paths and check that memory levels off. | CV, WASM, QA |
| `wasm-loading` | Load opencv.js and any .wasm file, detect readiness, and handle load failure. | CV, WASM, OPS |
| `web-worker-messaging` | Use typed messages, transferable buffers, job ids, timeouts, and worker restart. | CV, WASM, FE, QA |
| `performance-profiling` | Measure load time, grading time, and memory on slow devices, and set budgets. | CV, WASM, QA |

### Data

| Skill | Definition | Shared by |
|---|---|---|
| `indexeddb-schema` | Design stores, indexes, versions, and migrations. | IDB (only) |
| `indexeddb-transactions` | Write atomic saves and deletes; handle abort, blocked, versionchange, and VersionError. | IDB, FE, QA |
| `blob-and-quota` | Store image Blobs, release object URLs, estimate usage, request persistence, and handle quota errors. | IDB, FE, QA |

### Design

| Skill | Definition | Shared by |
|---|---|---|
| `user-flows-and-states` | Map each task and its empty, loading, success, error, and recovery states, including data-loss warnings. | UX, UI, FE, QA |
| `apple-hig` | Apply Human Interface Guidelines principles for clarity, feedback, touch targets, and familiar patterns, adapted to the web. | UX, UI |
| `liquid-glass-ui` | Create layered translucent surfaces with CSS, with solid fallbacks and readable contrast. | UI, FE |
| `design-system` | Define color, type, spacing, motion, and component states, including dark mode. | UI, FE |
| `accessibility` | Support keyboard and screen readers, contrast, reduced motion and transparency, and a non-drag way to place markers. | UX, UI, FE, QA |

### Build, test, and deploy

| Skill | Definition | Shared by |
|---|---|---|
| `web-frontend` | Build with HTML, CSS, and JavaScript modules, with a responsive layout. | UI, FE |
| `camera-and-file-input` | Handle upload, webcam permission, orientation, unsupported files, and stopping the camera. | UX, FE, QA |
| `browser-testing` | Automate and manually test across browsers using a labeled set of sample photos. | CV, FE, QA |
| `devtools-debugging` | Use Console, Network, Sources, and Application to diagnose hangs and inspect or reset storage. | WASM, IDB, FE, QA |
| `netlify-static-deploy` | Configure netlify.toml, check file sizes, set MIME and cache headers, use versioned paths, verify, and roll back. | OPS (only) |
| `live-site-verification` | Check the deployed URL: headers, worker readiness, webcam over HTTPS, and persistence after refresh. | WASM, QA, OPS |

## Skill matrix
`x` means the agent needs the skill.

| Skill | ORC | META | CV | WASM | IDB | UX | UI | FE | QA | OPS |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `task-orchestration` | x | x |  |  |  |  |  |  |  |  |
| `agent-design` |  | x |  |  |  |  |  |  |  |  |
| `interface-contracts` | x | x | x | x | x |  |  | x |  |  |
| `evidence-based-handoff` | x | x | x | x | x | x | x | x | x | x |
| `static-browser-only` | x | x | x | x | x |  |  | x | x | x |
| `opencv-pipeline` |  |  | x |  |  |  |  |  |  |  |
| `perspective-geometry` |  |  | x |  |  |  |  | x |  |  |
| `mat-memory-safety` |  |  | x | x |  |  |  |  | x |  |
| `wasm-loading` |  |  | x | x |  |  |  |  |  | x |
| `web-worker-messaging` |  |  | x | x |  |  |  | x | x |  |
| `performance-profiling` |  |  | x | x |  |  |  |  | x |  |
| `indexeddb-schema` |  |  |  |  | x |  |  |  |  |  |
| `indexeddb-transactions` |  |  |  |  | x |  |  | x | x |  |
| `blob-and-quota` |  |  |  |  | x |  |  | x | x |  |
| `user-flows-and-states` |  |  |  |  |  | x | x | x | x |  |
| `apple-hig` |  |  |  |  |  | x | x |  |  |  |
| `liquid-glass-ui` |  |  |  |  |  |  | x | x |  |  |
| `design-system` |  |  |  |  |  |  | x | x |  |  |
| `accessibility` |  |  |  |  |  | x | x | x | x |  |
| `web-frontend` |  |  |  |  |  |  | x | x |  |  |
| `camera-and-file-input` |  |  |  |  |  | x |  | x | x |  |
| `browser-testing` |  |  | x |  |  |  |  | x | x |  |
| `devtools-debugging` |  |  |  | x | x |  |  | x | x |  |
| `netlify-static-deploy` |  |  |  |  |  |  |  |  |  | x |
| `live-site-verification` |  |  |  | x |  |  |  |  | x | x |

## Skills by agent

- **ORC** (`orchestrator`, 4): `task-orchestration`, `interface-contracts`, `evidence-based-handoff`, `static-browser-only`
- **META** (`meta-agent`, 5): `task-orchestration`, `agent-design`, `interface-contracts`, `evidence-based-handoff`, `static-browser-only`
- **CV** (`opencv-js-expert`, 10): `interface-contracts`, `evidence-based-handoff`, `static-browser-only`, `opencv-pipeline`, `perspective-geometry`, `mat-memory-safety`, `wasm-loading`, `web-worker-messaging`, `performance-profiling`, `browser-testing`
- **WASM** (`webassembly-expert`, 9): `interface-contracts`, `evidence-based-handoff`, `static-browser-only`, `mat-memory-safety`, `wasm-loading`, `web-worker-messaging`, `performance-profiling`, `devtools-debugging`, `live-site-verification`
- **IDB** (`indexeddb-expert`, 7): `interface-contracts`, `evidence-based-handoff`, `static-browser-only`, `indexeddb-schema`, `indexeddb-transactions`, `blob-and-quota`, `devtools-debugging`
- **UX** (`ux-designer-apple-hig`, 5): `evidence-based-handoff`, `user-flows-and-states`, `apple-hig`, `accessibility`, `camera-and-file-input`
- **UI** (`ui-designer-apple-liquid-glass`, 7): `evidence-based-handoff`, `user-flows-and-states`, `apple-hig`, `liquid-glass-ui`, `design-system`, `accessibility`, `web-frontend`
- **FE** (`frontend-engineer`, 15): `interface-contracts`, `evidence-based-handoff`, `static-browser-only`, `perspective-geometry`, `web-worker-messaging`, `indexeddb-transactions`, `blob-and-quota`, `user-flows-and-states`, `liquid-glass-ui`, `design-system`, `accessibility`, `web-frontend`, `camera-and-file-input`, `browser-testing`, `devtools-debugging`
- **QA** (`qa-test-engineer`, 13): `evidence-based-handoff`, `static-browser-only`, `mat-memory-safety`, `web-worker-messaging`, `performance-profiling`, `indexeddb-transactions`, `blob-and-quota`, `user-flows-and-states`, `accessibility`, `camera-and-file-input`, `browser-testing`, `devtools-debugging`, `live-site-verification`
- **OPS** (`netlify-deploy-expert`, 5): `evidence-based-handoff`, `static-browser-only`, `wasm-loading`, `netlify-static-deploy`, `live-site-verification`

## Who owns what
To keep shared skills from causing overlapping work:

| Deliverable | Owner | Independent check |
|---|---|---|
| Plan, task board, final acceptance | ORC | user |
| Agent definitions and skills | META | ORC |
| Grading pipeline | CV | QA |
| Worker, loading, recovery | WASM | QA |
| Database module | IDB | QA |
| Flows, states, interface wording | UX | QA |
| Visual system and component specs | UI | UX |
| App code and integration | FE | QA |
| Test plan and test results | QA | ORC |
| Netlify config and release | OPS | QA |

- CV owns what the pixel processing does; WASM owns how and where it runs.
- UX owns behavior; UI owns appearance; FE implements both.
- QA reports defects; the owner fixes them.

## Suggested order
1. META writes the agent definitions; ORC sets up the plan.
2. WASM, CV, and OPS prove the riskiest part first: the pinned opencv.js loads in a worker on a real Netlify deploy (see the open items in [README.md](README.md)).
3. UX defines flows, then UI defines the visual system. CV and IDB agree on interfaces with FE.
4. CV, WASM, IDB, and FE build; QA tests each piece as it arrives.
5. OPS releases; QA verifies the live site; ORC accepts.

## Roles left out
- **Backend, API, cloud database, authentication, DevOps/server:** there is no server or account system.
- **Machine learning engineer:** the planned grader uses classic image processing, with no model training.
- **Separate performance, accessibility, security, and documentation agents:** at this size, performance and accessibility are shared skills, privacy is covered by `static-browser-only`, and each owner documents their own work. Security has no dedicated reviewer; add one if the app starts loading third-party scripts or handling data beyond what stays in the browser. Student names and grades are personal data: keep them on the device.
