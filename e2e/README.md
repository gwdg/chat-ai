# End-to-end tests

Two suites live here:

- **`tests/`** — deterministic Playwright Test scenarios. Real clicks, explicit selectors,
  mocked upstream APIs. This is the default suite and needs no model or API key.
- **`scenarios/` + `src/`** — the VLM-driven suite, where a vision model clicks through markdown
  scenarios and judges screenshots. Slower, non-deterministic, run manually.

## Deterministic browser suite

Each user scenario is its own readable file in `tests/`, so it can be run alone:

| file | user action |
| --- | --- |
| `chat-persistence.spec.ts` | send a prompt, then reload and find the exchange still there |
| `mcp-persistence.spec.ts` | a configured MCP server survives a reload, also with a second tab open |
| `model-selector.spec.ts` | switch the conversation model |
| `theme-toggle.spec.ts` | toggle dark mode and keep it after a reload |
| `language-toggle.spec.ts` | switch the interface to German |
| `tutorial-select-model.spec.ts` | complete the one-step "Select a model" tutorial |
| `tutorial-search-chats.spec.ts` | complete the gated two-step "Search chats" tutorial |
| `tutorial-meta-chat-catalogs.spec.ts` | four-step catalog tutorial with two messages |
| `tutorial-catalog-availability.spec.ts` | the catalogs list only the guides this build can run |
| `tutorial-catalog-gated.spec.ts` | the same check on the lean build (project `tutorial-gated`) |
| `tutorial-backup-restore.spec.ts` | walk the restore guide into Data → Encrypted backup |
| `workspace-create.spec.ts` | create a workspace and open its file browser |
| `arcana-tags.spec.ts` | filter an Arcana's files and a chat's retrieval by tag, against a mock saia-rag |
| `sidebar-scroll.spec.ts` | keep the sidebar list position when a topic or workspace page opens |
| `chat-file-upload.spec.ts` | attach a text file and send it with a prompt |
| `chat-html-rendering.spec.ts` | render a fenced HTML block in a sandboxed iframe |
| `chat-latex-rendering.spec.ts` | inline KaTeX math and a fenced LaTeX block |
| `chat-codemode-png.spec.ts` | create a PNG through the codemode tool in a workspace |
| `agent-opencode.spec.ts` | connect a local OpenCode agent and run a shell turn (opt-in) |
| `agent-agentic-tasks.spec.ts` | a local OpenCode agent writes, runs and edits a script (opt-in) |
| `chat-real-model.spec.ts` | ask a real model behind your own back service (opt-in) |
| `saia-fs.spec.ts` | browse and mount the SAIA filesystem from a real service (opt-in) |

Every run writes the screenshots and step narratives to
`results/documentation/<scenario>/<project>/` (gitignored). A curated set is checked in under
[`docs/e2e-screenshots/`](../docs/e2e-screenshots), so the tutorial behaviour is visible without
running anything:

![The tutorial catalog on /meta](../docs/e2e-screenshots/tutorial-catalog.png)

![The lean build no longer offers guides for the modules it switched off](../docs/e2e-screenshots/tutorial-catalog-gated.png)

![The restore guide leads into Data → Encrypted backup](../docs/e2e-screenshots/tutorial-backup-restore.png)

### Setup

```bash
cd e2e
npm run setup:e2e                        # Playwright chromium + firefox, verifies everything
npm run setup:e2e -- --with-deps         # also the host libraries (sudo)
npm run setup:e2e -- --webkit            # add WebKit
npm run setup:e2e -- --install-chrome    # add Google Chrome through apt
npm run analyze:check                    # verify only, install nothing
```

`scripts/install-browsers.sh` is idempotent and ends with the same launch/matrix check as
`npm run analyze:check`. It also installs Playwright's bundled ffmpeg, which the documentation
fixture uses to record one video per test; when the binary is missing the run still passes and only
the videos are skipped. The Chrome projects use `channel: "chrome"`, so a system Google Chrome must
be installed; the script reports it and can install it with `--install-chrome`.

`npm test:e2e` starts its own Vite dev server, so the normal front/back stack is **not** needed.
It uses `fixtures/front.e2e.json` (port 8090) via `CONFIG_LOCATION`, which overrides the usual
`secrets/front.json`. A second instance runs `fixtures/front.e2e-gated.json` on port 8094 with the
optional modules (tools, feedback, choices, the browser agent, agents, Arcanas, sync) switched off;
it is the `tutorial-gated` project, and it is skipped in the opt-in modes (real model, SAIA
filesystem, OpenCode) and when `E2E_APP_URL` points at an app without `E2E_GATED_APP_URL` beside it.
Both instances need their own Vite server because every `VITE_MODULE_*` value is compiled in at
startup.

`npm run serve:e2e` starts the same two instances plus a small mock upstream
(`scripts/mock-upstream.mjs`, port 8091) outside Playwright, so the app can be opened and clicked
through by hand; `--default` or `--gated` starts only one of them.

`tests/arcana-tags.spec.ts` needs an Arcana service the browser can reach, and the app derives it
from `backendPath` alone (`<backendPath>/mcp/saia-rag`, `AGENTS.md` §4.31) — a value that is
compiled in at Vite startup. So the suite starts a third instance from
`fixtures/front.e2e-rag.json` on port 8095, pointed at `scripts/mock-saia-rag.mjs` on 8096: a
deterministic stand-in that answers the availability probe, MCP over plain JSON, and one
`demo/papers` collection whose files carry the tags `finance` and `hr`. It belongs to the mocked
matrix, so `npm run test:e2e` runs it; `E2E_RAG=0` drops it (and its two servers) for a shorter run,
`E2E_RAG_APP_URL` points the project at an app you started yourself, and `E2E_RAG_MOCK_URL` tells
the spec where the mock's call log (`GET /__calls`) is. The ports are fixed in the fixture and the
config (app 8095, mock 8096) because the app's `backendPath` is compiled in. The project is
desktop-only: it drives the Arcana page and a chat turn, not device-specific layout. Run it alone
with `npm run test:arcana`.

### Run

```bash
cd e2e
npm run test:e2e:chrome                 # Chrome desktop + tablet + phone
npm run test:e2e                        # the same plus Firefox desktop
npm run test:e2e:ui                     # interactive Playwright UI
npm run analyze                         # check env, run all projects, summarise results

npx playwright test --project=chrome-desktop
npx playwright test tests/chat-persistence.spec.ts
npx playwright test tests/chat-persistence.spec.ts --project=chrome-phone
npm run test:e2e:report                 # last HTML report
npm run test:opencode                   # opt-in local agent scenario, see below
npm run test:real                       # opt-in real-model scenario, see below
```

`scripts/run-tests.sh` (npm alias `test:e2e:spec`) builds those project flags for you, so one spec
can be checked on every device class in one command:

```bash
cd e2e
npm run test:e2e:spec                                  # every spec, chrome-desktop
npm run test:e2e:spec -- --all                         # all four device projects
npm run test:e2e:spec -- --phone --tablet              # two projects
npm run test:e2e:spec -- tests/tutorial-backup-restore.spec.ts --all
npm run test:e2e:spec -- --gated                       # the lean build, project tutorial-gated
npm run test:e2e:spec -- --headed -- --grep tutorial   # anything after -- goes to Playwright
```

Results go to `e2e/results/` (gitignored): the HTML report under `results/html`, traces,
screenshots and videos of failures under `results/test-results`, and the analyser's JSON reports
plus `latest.json` under `results/analysis`.

### Performance budgets

`npm run test:perf` runs one desktop Chromium scenario against a production Vite preview and writes
the measured values to the Playwright report annotations:

- page ready and navigation DOMContentLoaded under `PERF_LOAD_BUDGET_MS`
- Chat settings click-to-visible under `PERF_INTERACTION_BUDGET_MS`
- 120 prompt input updates under `PERF_INPUT_BUDGET_MS`
- per-update dispatch p95/max under `PERF_INPUT_DISPATCH_BUDGET_MS`
- per-update frame p95/max under `PERF_INPUT_FRAME_BUDGET_MS`
- no main-thread long task over `PERF_LONG_TASK_BUDGET_MS`

There are two profiles, and the report annotation names the one that ran
(`profile=dedicated` / `profile=shared-runner`):

| Budget | Dedicated machine | Shared CI runner |
| --- | --- | --- |
| `PERF_LOAD_BUDGET_MS` | 2000 | 4000 |
| `PERF_INTERACTION_BUDGET_MS` | 1500 | 3000 |
| `PERF_INPUT_BUDGET_MS` | 5000 | 10000 |
| `PERF_INPUT_DISPATCH_BUDGET_MS` | 8 | 20 |
| `PERF_INPUT_FRAME_BUDGET_MS` | 32 | 64 |
| `PERF_LONG_TASK_BUDGET_MS` | 500 | 1000 |

`CI=true` selects the shared-runner profile; `PERF_DEDICATED=1` keeps the tight numbers on CI when
the job runs on a machine of its own, and any `PERF_*` variable overrides its row. The tight numbers
are measured, not aspirational: 2000 ms cold load and 8 ms dispatch hold on a dedicated machine,
while the same bundle measured 9 ms dispatch on a loaded runner — which is why the CI profile exists.

The script builds the mocked fixture, serves it at `127.0.0.1:8097`, and stops it afterward. The
performance spec is excluded from the device matrix. Point it at an existing build with
`E2E_APP_URL=http://127.0.0.1:8088`; use `PERF_LOAD_BUDGET_MS=5000` when measuring a Vite dev server.

### Documentation screenshots and narratives

Every run also writes user-facing documentation under
`results/documentation/<scenario>/<project>/`, for example:

```
results/documentation/chat-file-upload/chrome-desktop/
  index.md     # list of every documented step
  1.md         # what the user did and what the system answered
  1.png        # screenshot after that step
  2.md
  2.png
```

The folder name is the spec file without `.spec.ts`; the second level is the Playwright project,
so the same scenario can be compared across browsers and device classes (`chrome-desktop`,
`chrome-tablet`, `chrome-phone`, `firefox-desktop`). This output is documentation, not a test
artifact: the Markdown files describe the user input and the system response, and the screenshots
show the application state after the step.

`doc` is an automatic fixture. A scenario that calls `doc.step()` gets one screenshot and one
Markdown file per step:

```ts
await doc.step(
  "Attach a text file",
  {
    user: "The user attaches meeting-notes.txt.",
    system: "The file appears as an attachment card above the prompt box.",
  },
  async () => {
    await page.locator('input[type="file"]').setInputFiles(/* … */);
    await expect(card).toBeVisible();
  },
);
```

A scenario that does not call `doc.step()` still gets one automatic final screenshot, so no
scenario is left undocumented. Re-running a scenario replaces its folder. The output root can be
changed with `E2E_DOCUMENTATION_DIR`; `E2E_DOC_DEBUG=1` logs which folders are created.

#### Automatic visual verification

Screenshots are checked against the narrative with the SAIA Gemma vision model
(`gemma-4-31b-it`). Add a `shows` sentence to a step and the recorded image is sent to the model
after the test finishes:

```ts
await doc.step(
  "Open the tutorial catalog",
  {
    user: "The user clicks the tutorials button above the prompt box.",
    system: "The catalog opens and the guide advances to Step 2 of 4.",
    shows: "the Meta chat with the tutorial catalog open above the prompt input",
  },
  async () => {
    /* … */
  },
);
```

Every step with `shows` gets a `## Visual check` section in its Markdown file, containing the
expectation and the model's verdict. A `NO` verdict (or a persistent API error) fails the test when
the test itself passed, so a screenshot that shows the wrong layout — for example the phone sidebar
drawer covering the Meta chat — cannot silently reach the documentation.

Credentials are read at runtime from `secrets/back.json` (`apiEndpoint` + `apiKey`), the same file
the back proxy uses. They are never copied into the repository. Override them with environment
variables:

| env | default | meaning |
| --- | --- | --- |
| `E2E_VISION` | `auto` | `auto` enables the checks when credentials exist; `1` requires them; `0` disables them |
| `SAIA_API_ENDPOINT` | `apiEndpoint` from `back.json` | OpenAI-compatible base URL |
| `SAIA_API_KEY` | `apiKey` from `back.json` | API key for the vision model |
| `E2E_VISION_MODEL` | `gemma-4-31b-it` | model that answers the checks |
| `E2E_VISION_CONCURRENCY` | `3` | parallel requests per worker |

```bash
npm run test:e2e                         # checks on when credentials are available
E2E_VISION=0 npm run test:e2e            # documentation only, no model calls
E2E_VISION=1 npm run test:e2e            # fail if the checks cannot run
```

The checks run in the fixture teardown, in parallel and with retries for transport errors. They are
part of the normal suite, so a scenario's own `test.slow()` and the bumped test timeout cover them.

### Analyser

`npm run analyze` checks the environment first, then runs the suite and reports per-project totals,
coverage gaps and the first lines of failures with their trace paths. It skips a project whose
browser cannot launch and says why instead of producing a wall of identical failures.

```bash
npm run analyze -- --check                     # environment only
npm run analyze -- --project=chrome-phone      # one project
npm run analyze -- --grep "workspace"          # one area
npm run analyze -- --json                      # machine-readable summary
```

`--check` verifies Playwright, the browser bundles, system Chrome, host libraries, the test matrix
read from the real config, and (when enabled) the local OpenCode server. A run without `--check`
writes `results/analysis/report-<timestamp>.json`, `run-<timestamp>.log` and `latest.json`.

### Projects (browsers and device classes)

| project | browser | viewport / device |
| --- | --- | --- |
| `chrome-desktop` | system Chrome | 1440 × 900 desktop |
| `chrome-tablet` | system Chrome | iPad Pro 11 landscape, 1194 × 834 |
| `chrome-phone` | system Chrome | Pixel 7 |
| `firefox-desktop` | Playwright Firefox | 1440 × 900 desktop |
| `opencode-local` | system Chrome | 1440 × 900, only with `E2E_OPENCODE=1` |
| `real-model` | system Chrome | 1440 × 900, only with `E2E_REAL_MODEL=1` |

The two opt-in modes replace the mocked matrix for that run: they start their own app instance
(`opencode-local` uses the mocked one plus a real local OpenCode server, `real-model` uses the app
built against your back service).

The tablet is deliberately 1194 px wide: the app's desktop breakpoint is 1280 px, so this exercises
the tablet layout (rail sidebar plus overlay drawer). A 1280 × 720 desktop is not used because the
Meta chat "What's new" panel squeezes the prompt row until the model chip covers the send button.

WebKit is opt-in because it needs host libraries that `npm i` does not install:

```bash
sudo npx playwright install-deps webkit
E2E_WEBKIT=1 npm run test:e2e
```

### Local OpenCode agent (opt-in)

`tests/agent-opencode.spec.ts` exercises the real browser→OpenCode path instead of mocking it. The
scenario adds an agent in **OpenCode server** mode with the server URL and password, checks that the
created session exists on the server, opens the agent page and runs a `!echo` shell turn, which
comes back through the same event stream as model replies.

```bash
opencode --version                       # must be on PATH
npm run test:opencode                    # starts opencode serve and runs the scenario
npm run opencode:serve                   # just the server, for manual poking
npm run opencode:check                   # probe a running server
```

`E2E_OPENCODE=1` adds the `opencode-local` project and a second Playwright `webServer` that runs
`scripts/opencode-server.mjs`. The wrapper binds `127.0.0.1:4096`, sets a fixed basic-auth password
so the test is deterministic, and waits for the server before the browser starts.

| env | default | meaning |
| --- | --- | --- |
| `E2E_OPENCODE` | unset | set to `1` to enable the project and web server |
| `E2E_OPENCODE_URL` | `http://127.0.0.1:4096` | use an already running server instead of starting one |
| `E2E_OPENCODE_USERNAME` | `opencode` | basic-auth user |
| `E2E_OPENCODE_PASSWORD` | `e2e-local-password` | basic-auth password |
| `E2E_OPENCODE_PORT` | `4096` | port the bundled server binds |
| `E2E_OPENCODE_PROJECT` | `results/opencode/project` | working directory for the server |

The shell turn is deliberate: it proves session creation, prompt delivery and event streaming
without depending on a model provider or network access. If `E2E_OPENCODE_URL` points at an
existing server, start it with the same password (`OPENCODE_SERVER_PASSWORD=... opencode serve`).

#### Agentic tasks with a scripted model

`tests/agent-agentic-tasks.spec.ts` goes one step further and sends a **prompt**, so OpenCode has
to run a real tool loop. A real model would make that non-deterministic, so the run also starts
`scripts/scripted-model.mjs`: an OpenAI-compatible server that answers with a fixed script —

1. `write hello.py`, then `shell python3 hello.py`, then `read hello.py`, then a text answer;
2. on the second prompt, `edit hello.py`, run it again, and report the new output.

OpenCode executes those tools itself, so the file on disk, the exit status, the tool results and
the rendered cards are genuine; only the choice of tool is scripted. The scenario adds an agent,
opens its page, expands the `write`, `shell` and `read` cards, previews `hello.py` in the docked
panel, edits the greeting and checks the file on disk both times.

`scripts/opencode-server.mjs` writes the `scripted` provider into the project's `opencode.json`
when `E2E_SCRIPTED_MODEL_URL` is set, which Playwright does for this run. Start the two specs
separately or together:

```bash
npm run test:opencode           # both local-agent specs
npm run test:opencode:agentic   # only the agentic scenario
```

| env | default | meaning |
| --- | --- | --- |
| `E2E_SCRIPTED_MODEL_URL` | `http://127.0.0.1:4100` | an already running scripted model; when set, the bundled one is not started |
| `E2E_SCRIPTED_MODEL_PORT` | `4100` | port the bundled scripted model binds |

With `E2E_OPENCODE_URL` set, the agentic scenario skips itself: a server you started has to
configure the `scripted` provider (and `scripted/agentic` as a model) on its own.

### Real model behind a back service you started (opt-in)

The default suite replaces the model with mocks; that is what makes it deterministic. To exercise
the real thing, start the back proxy yourself (it reads the API key from `secrets/back.json`) and
run the real-model mode **instead**:

```bash
cd back && npm run start                 # :8081
cd e2e  && npm run test:real             # E2E_REAL_MODEL=1, project=real-model
```

The two are separate modes, not layers. `npm run test:e2e` starts the mocked app on port 8090 (and
the lean one on 8094) and runs the deterministic scenarios; `npm run test:real` starts a second app
instance on port 8092
whose config points at `E2E_BACKEND_URL`, runs only `chat-real-model.spec.ts`, and does not start
the mocked instance. Combining them (or either with `E2E_OPENCODE=1`) in one run is refused with a
clear config error, because each mode needs its own app instance.

The front end reads its backend URLs at Vite startup, so the real-mode config is generated from
`fixtures/front.e2e.json` into `results/front.e2e-real.json` (gitignored): `backendPath` becomes
`E2E_BACKEND_URL`, `modelsPath` and `userDataPath` become its `/models` and `/user` routes, and the
title/chat model id becomes `E2E_REAL_MODEL_ID`. Everything else — modules, prompt defaults, the
announcement — stays the same, so the scenario renders the same app.

`tests/chat-real-model.spec.ts` asks "What is 17 + 25? Reply with just the number." and checks that

- the model chip is no longer "Alpha Mock Model", so `/models` really came from your backend,
- the streamed answer contains `42`, i.e. the model's own output rather than a fixture,
- no `Mocked reply` text appears anywhere.

Documentation and the Gemma vision check still run, so the mode writes
`results/documentation/chat-real-model/real-model/` and its `shows` sentence is verified against the
real answer. The wording is not deterministic, which is exactly why this mode is separate from the
default matrix.

Documentation folders are keyed by scenario and project only, and the real-mode projects reuse the
mocked device names (`chrome-tablet`, …). Running the other mode therefore replaces the screenshots
in the same folder; re-run the mode whose output you want to keep.

| env | default | meaning |
| --- | --- | --- |
| `E2E_REAL_MODEL` | unset | `1` switches the run to the real-model mode |
| `E2E_BACKEND_URL` | `http://127.0.0.1:8081` | back service that holds the API key |
| `E2E_REAL_MODEL_ID` | `default.model.id` from `fixtures/front.e2e.json` | model id for the conversation and title generation; the matching entry from the real `/models` response replaces it, and the app falls back to the first listed model |
| `E2E_REAL_APP_URL` | `http://127.0.0.1:8092` | app instance to test, when you serve the build yourself |
| `E2E_APP_URL` | unset | test an already running app instance; no dev server is started, and the real mode uses it as well if `E2E_REAL_APP_URL` is unset |

`npm run analyze:check` probes the backend in this mode and fails with the reason when `/models`
returns no models. The status is always 200 — even for a rejected key — so the check reads the body.

### Real SAIA filesystem (opt-in)

`tests/saia-fs.spec.ts` exercises the workspace's **SAIA Files** drive against a real saia-fs
service. Chat AI probes `<backendPath>/mcp/saia-fs` (`AGENTS.md` §4.31), which the engine's generic
MCP hop forwards to the SAIA registry and stamps with the caller's identity. A local stack has no
such hop, so the run starts `scripts/saia-fs-edge.mjs`, a stand-in that forwards
`/mcp/saia-fs/<path>` to the registry's `/services/saia-fs/<path>` and maps `oidc_claim_uid` onto
`x-auth-claim-uid`; the scenario then runs the whole browser → edge → registry → saia-fs path. The
scenario creates a workspace, waits for the drive, opens the caller's account folder, asserts the
listing, mounts the folder into the workspace in the create dialog, and then reopens the same mount
through the workspace row's **Edit storage** entry. `/models`, `/user` and `/chat/completions` stay
mocked, so no model is needed.

```bash
cd e2e
E2E_SAIA_FS=1 npm run test:saia-fs                          # edge -> registry -> saia-fs
E2E_SAIA_FS=1 E2E_SAIA_FS_URL=http://127.0.0.1:8003 npm run test:saia-fs # edge -> bare instance
E2E_SAIA_FS=1 E2E_SAIA_FS_BACKEND_URL=https://host/base npm run test:saia-fs # a real deployment
```

The app is always generated with `backendPath` pointing at the edge (or the deployment named by
`E2E_SAIA_FS_BACKEND_URL`) and `fakeAuthHeaders` carrying both the claim and `x-auth-claim-uid`,
because the engine forwards that header verbatim. A failure names the probe URL, its status and
body, a repeat request from Node (so a browser CORS refusal is distinguishable from a 404) and the
full traffic list.

| env | default | meaning |
| --- | --- | --- |
| `E2E_SAIA_FS` | unset | `1` switches the run to the saia-fs mode |
| `E2E_SAIA_FS_URL` | unset (the edge forwards to the registry) | bare saia-fs instance the edge talks to, e.g. `http://127.0.0.1:8003` |
| `E2E_SAIA_FS_BACKEND_URL` | unset (the app uses the edge's URL) | `backendPath`; naming it skips the edge and uses a real MCP hop |
| `E2E_SAIA_FS_REGISTRY` | `http://127.0.0.1:5000` | registry the edge forwards to |
| `E2E_SAIA_FS_USER` | `tester` | identity the request carries (`oidc_claim_uid` for the edge, `x-auth-claim-uid` for a real hop) |
| `E2E_SAIA_FS_ENTRY` | `local-testing` | folder in the account root the scenario expects and mounts; empty skips that step |
| `E2E_SAIA_FS_APP_URL` | `http://127.0.0.1:8093` | app instance to test, when you serve it yourself |

The app instance is generated from `fixtures/front.e2e.json` into
`results/front.e2e-saia-fs.json` (gitignored), like the real-model mode. It is a separate mode: do
not combine it with `E2E_REAL_MODEL` or `E2E_OPENCODE`.

### Mocked upstream APIs and settings

`tests/fixtures.ts` registers `page.route` handlers before the first navigation, so no back service
is required:

- `GET /models` returns two models; the first **must** use the id configured as the default model
  (`deepseek-v4.1-flash-1017`). The app replaces an unknown stored model with a bare object and the
  selector then crashes on missing capability arrays.
- `GET /user` returns a fixed user.
- `POST /chat/completions` streams deterministic reply text and returns a fixed title for
  non-streaming calls.

The handlers come from the `mockUpstream` option fixture, which is `true` by default. The opt-in
`real-model` project sets it to `false`, so those three requests go to the back service instead of
being intercepted; everything else (browser state, documentation, vision checks) is the same.

`E2E_APP_URL` points the suite at an already running instance (for example a deployment) and skips
the bundled dev server.

### Layout helpers

`tests/fixtures.ts` also owns the device-class handling, because the app renders three different
sidebars and two model selectors:

- `openSidebar` / `closeSidebarOverlay` / `sidebarDrawerOpen` use the drawer's `translate-x-0`
  class. `isVisible()` reports a closed drawer as visible, since it is only translated off-screen.
- `showTutorialPanel` re-opens the drawer after a step needs content outside it (phone: hamburger,
  tablet: compact `Tutorial progress` rail button).
- `modelSelectorButton` returns the header picker below `md` and the prompt-box chip otherwise
  (the prompt chip is `hidden md:flex`).

## VLM end-to-end tests

A vision-language model uses the Chat AI front end in a real browser (Playwright) and judges
markdown scenarios. Run manually against a local dev stack.

### Run
```
# needs front (:8080) and back (:8081) running, see AGENTS.md §3
cd e2e
npm i && npx playwright install chromium   # once
npm run e2e                                       # all scenarios
npm run e2e -- scenarios/chat-basic.md --headed
```
The VLM uses `apiEndpoint` + `apiKey` from `secrets/back.json`. Overrides via env:

| env                | default                  |
|--------------------|--------------------------|
| `E2E_APP_URL`      | `http://localhost:8080`  |
| `E2E_VLM_URL`      | `apiEndpoint` of back.json |
| `E2E_VLM_KEY`      | `apiKey` of back.json    |
| `E2E_VLM_MODEL`    | `gemma-4-31b-it`         |
| `E2E_BACK_CONFIG`  | `secrets/back.json`      |

Exit code is 1 if any scenario fails. `results/<timestamp>/index.html` shows per step the labeled
screenshot the VLM saw, its reasoning, action, errors, full prompt and raw reply.

### Scenarios
`scenarios/*.md`: YAML frontmatter + free markdown passed verbatim to the VLM.

| key         | values                  | default             |
|-------------|-------------------------|---------------------|
| `title`     | text                    | file name           |
| `start`     | path                    | `/`                 |
| `viewports` | list of `desktop`, `mobile` | both            |
| `language`  | `en`, `de-de`           | `en`                |
| `max_steps` | int                     | 25                  |

Write concrete `## Steps` and checkable `## Expected` bullets; the VLM only sees screenshots.

### How it works
- Each run gets a fresh browser context, so IndexedDB and localStorage start empty (no chats,
  first-visit dialogs appear). The UI language comes from the browser locale.
- Each step: interactive elements get numbered labels (set-of-marks); the VLM gets the
  screenshot, element list and action log and answers with one JSON action
  (`click`, `type`, `press`, `scroll`, `goto`, `wait`, `done`).
- Calls are stateless (one image per call) to bound cost; the log carries earlier reasoning.
- `checks.md` lists defects judged on every screenshot.
