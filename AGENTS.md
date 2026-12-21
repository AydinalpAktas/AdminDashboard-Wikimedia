# AGENTS.md: instructions for AI coding assistants

This file is for any AI assistant (Claude Code, Codex, Copilot, Cursor, Gemini, ...) working in this repository. Read it fully before changing anything. The full project record (deadlines, grading, timeline) is in `CLAUDE.md`. If the two disagree, ask your human.

## 1. Rules that come before everything else

This is a graded group homework. **Each student is graded on the commits they make to their own layer.**

1. **Work only in your human's layer.** Ask your human which person they are (A, B or C) before writing code. Do not create, fill in or "helpfully finish" files in another person's layer, even as stubs or examples. If something is missing from another layer, use a fake in your own tests and tell your human what is missing.
2. **Do not commit or push** unless your human asks. Commits must be made by your human from their own account.
3. **Do not change another layer's interface.** Only the owner changes it, with their human's approval. See section 4.
4. **Do not write report or slide text.** Code comments and the README are fine.
5. **Do not add or upgrade dependencies** without following section 7.

| Person | Layer | Folder | Tests |
|---|---|---|---|
| A | Model | `src/model/` | `tests/model/` |
| B | ViewModel | `src/viewmodel/` | `tests/viewmodel/` |
| C | View | `src/view/` | `tests/view/` |

## 2. What we are building

A live dashboard of Wikimedia edit activity using the **MVVM** pattern (not MVC: there is no controller). The browser reads the public Wikimedia EventStreams `recentchange` feed (Server-Sent Events) directly. There is no backend and no database.

- Charts: edits per minute, bot vs. human, most active wikis, edit types.
- User actions: pause/resume, filter by wiki and edit type, alert threshold (reject negative or non-numeric input), "connection lost" with a Retry button, demo-data toggle.
- Settings (filter, threshold) persist in `localStorage`. Edit history does not.

Stack: React 19 + TypeScript + Vite, MobX + `mobx-react-lite`, Recharts, Zod, Vitest, deployed on Cloudflare Workers (static assets).

## 3. Architecture and dependency rules

```
View  ──knows──▶  ViewModel  ──knows──▶  Model
```

Each layer talks **only to its neighbour**. Data still flows back up: the Model calls the ViewModel through callbacks, and the ViewModel updates the View through MobX data binding. Neither of them imports the layer above.

| From \ may import | model | viewmodel | view | React / Recharts / mobx-react-lite |
|---|---|---|---|---|
| `model/` | yes | no | no | no |
| `viewmodel/` | **`import type` only** (interfaces, never `LiveSource`/`DemoSource`) | yes | no | **no** (plain `mobx` is fine) |
| `view/` | **no** | yes | yes | yes |
| `main.tsx` | everything | | | |

`npm run lint` enforces this table (`eslint.config.js`). If lint reports `no-restricted-imports`, fix the design; do not disable the rule.

The ViewModel receives `DataSource` objects through its constructor; only `main.tsx` creates the concrete classes.

## 4. Layer interfaces: the agreements between neighbours

There is **no shared `contracts/` folder**. Each layer owns the interface it offers to the layer above, and writes it in its own folder, in its own commit. Until then, the agreement is this text (also in `CLAUDE.md` section 5). Status: **PROPOSED** until all three members confirm.

**Model -> ViewModel** (owned by Person A, in `src/model/`):

```ts
export interface EditRecord {
  wiki: string;       // e.g. "enwiki"
  type: string;       // "edit" | "new" | "log" | "categorize" ...
  bot: boolean;
  title: string;
  user: string;
  timestamp: number;  // unix SECONDS
}

export type ConnectionStatus = "connecting" | "live" | "error";

// Why an error happened
export type ConnectionError = "unreachable" | "lost" | "simulated";

export type StatusCallback = (s: ConnectionStatus, error?: ConnectionError) => void;

export interface DataSource {
  start(onRecord: (r: EditRecord) => void, onStatus: StatusCallback): void;
  stop(): void;
}
```

- Status order: `connecting` -> `live`, or `error`. After `stop()`, no more callbacks.
- The `error` argument is sent only with `"error"`: `unreachable` (never connected), `lost` (was live, then dropped), `simulated` (`DemoSource.simulateDrop()`).
- `LiveSource` retries by itself (3 times, 2 s apart by default) and reports `"connecting"` while retrying. `"error"` means it has given up.
- Invalid messages are dropped by the Model and never reach `onRecord`.

**ViewModel -> View** (owned by Person B, in `src/viewmodel/`), an interface the View can also implement with a fake:

- Chart data: `editsPerMinute` (list of `{ minute: string, count: number }`), `botVsHuman` (`{ bot, human }`), `topWikis` and `editTypes` (list of `{ name: string, count: number }`).
- State: `status`, `isPaused`, `isDemo` (suggested addition, for the "Demo mode" label), `filter` (`{ wiki: string | null, type: string | null }`, where `null` means "all"), `threshold`, `thresholdError`, `alertActive` (last complete minute above `threshold`, not the minute in progress).
- Commands: `pause()`, `resume()`, `setFilter(f)`, `setThreshold(value: string)`, `retry()`, `useDemo(on: boolean)`.
- `setThreshold` receives the **raw input text**. The ViewModel validates it and sets `thresholdError`.
- The ViewModel defines its **own** status type (it may have the same values) so the View never imports the Model's `ConnectionStatus`.

The shapes above are a starting point. The owner may adjust names while writing the code, as long as the neighbour is told.

**Changing an interface:**
1. Only the owner's assistant edits it, and only after the human approves.
2. The owner tells the neighbouring person the **same day** (CLAUDE.md rule).
3. Put the interface change in its **own commit**, before code that uses it.
4. Prefer additive changes: add a field instead of renaming one.

**Before an interface exists in the repo:** the layer above does not wait and does not write it for the owner. Write a temporary local type or fake **inside your own layer's tests or a `dev/` subfolder**, and switch to the owner's interface once it is committed.

## 5. Walking skeleton (target: Dec 19)

Before building features, get the thinnest possible version running end to end: **one record travels `DemoSource` -> ViewModel -> View, and one number appears on screen.** Each person builds only their own step.

| Step | Owner | Smallest commit |
|---|---|---|
| 1 | Model | Commit `EditRecord` and `DataSource` (section 4) **on their own**, then a `DemoSource` that emits a few fixed records. |
| 2 | ViewModel | Commit the interface for the View (section 4) **on its own**, then a store that takes a `DataSource` and exposes one value (for example the total edit count). |
| 3 | View | One `observer` component that shows that value, and connect the layers in `src/main.tsx` (section 6, "Composition root"). |

- Each person commits their own interface first, in its own commit. Nobody writes a step for someone else, not even "just to unblock".
- While waiting for the step below yours, use a temporary fake inside your own layer (section 4, "Before an interface exists in the repo").
- Once the skeleton runs, each layer grows independently: charts, filters, threshold, `LiveSource`, error handling.

## 6. Layer notes

These are notes, not code. Each person writes their own layer.

### Model (Person A), `src/model/`

- Suggested files: `EditRecord.ts` and `DataSource.ts` (the interfaces in section 4, commit these first), `parseEditRecord.ts` (Zod), `DemoSource.ts`, `LiveSource.ts`.
- Build `DemoSource` **first** after the interfaces. The others need it for their first end-to-end run (Dec 19).
- `LiveSource`: `EventSource` on `https://stream.wikimedia.org/v2/stream/recentchange`. Each message's `data` is JSON. Map `wiki`, `type`, `bot`, `title`, `user`, `timestamp` to `EditRecord`. Skip events whose `meta.domain` is `"canary"` (Wikimedia test events). On `onerror`, retry a few times, then report `"error"` with a reason (see section 4).
- `parseEditRecord(raw): EditRecord | null`. Return `null` instead of throwing on bad input.
- `DemoSource`: random but realistic records on a timer (a few per tick, mostly `enwiki` and `wikidatawiki`, about 30% bots). It needs a way to simulate a dropped connection (for example a method or constructor option that reports `"error"`), because the live demo must show a handled failure on cue.
- Tests: valid message -> record; missing or invalid fields -> `null`; canary -> skipped.
- Also owns: Cloudflare Workers deployment (`wrangler.toml`), reconnect retries inside `LiveSource`. Agreed split: the Model retries and reports why it failed; the ViewModel switches to demo on `"error"`.

### ViewModel (Person B), `src/viewmodel/`

- First commit the interface for the View (section 4), e.g. `DashboardViewModel.ts`.
- A MobX store that implements it. The constructor takes the live and demo `DataSource`s (`import type` from `model/`). `makeAutoObservable(this)`.
- Done: `DashboardStore`. Wiring in `main.tsx`: `const store = new DashboardStore(new LiveSource(), new DemoSource()); store.start();`
- Optional 3rd and 4th constructor arguments: settings storage (default `localStorage`) and `flushMs` (default 1000).
- Keep a buffer of recent records (for example the last 10 minutes). Derive every chart series with `computed` getters (`editsPerMinute`, `botVsHuman`, `topWikis`, `editTypes`) and apply `filter` inside them. This derivation is the core of the pattern for the report.
- New records are batched: they reach the charts once per `flushMs` (1 s), not one by one, because the live stream sends many records per second. The charts can lag up to 1 s. `flushMs = 0` applies them at once (used in tests).
- Data arrives in callbacks outside MobX actions. Wrap updates in `runInAction`, or make the handlers actions.
-`setThreshold(text)`: empty, non-numeric or negative input sets `thresholdError` and keeps the old threshold. `alertActive` is true when the last **complete** minute (the second-to-last point of `editsPerMinute`) is above `threshold`. The newest minute is still filling up, so using it would switch the alert off at the start of every minute.
- `pause()`/`resume()`: agree on what pause means (stop the source, or keep receiving but freeze the charts) and document it in a comment.
- `retry()` restarts the active source. `LiveSource` already retries by itself, so on `"error"` switch straight to the demo source and set `isDemo = true` (no retry counting here). Demo data must never be presented as live.
- Consider exposing the error reason so the View can show it (e.g. "Can't reach Wikimedia" vs "Simulated drop").
- Persist `filter` and `threshold` to `localStorage` and load them in the constructor. Handle missing or corrupt stored JSON.
- Tests: a fake `DataSource` with fixed records -> assert the series; invalid threshold -> error; error status -> fallback to demo.

### View (Person C), `src/view/`

- React components wrapped in `observer()` from `mobx-react-lite`, reading the ViewModel interface from React context.
- Charts with Recharts. Show `thresholdError`, the connection-lost banner with Retry, and the "Demo mode" label visibly.
- Develop against a hand-written fake with hard-coded values that implements the ViewModel interface (a temporary local type until Person B commits theirs).
- Tests: render with the fake; invalid threshold shows the error; error status shows Retry.

### Composition root, `src/main.tsx`

The only file that imports all layers: create the sources, pass them to the ViewModel constructor, render the View. It is a placeholder now. Whoever connects the layers first edits it, after telling the others, to avoid merge conflicts.

## 7. Dependency policy (supply-chain safety)

- **Every package version, including transitive ones, must be at least 3 days old.** `.npmrc` sets `min-release-age=3` (npm 11.10 or later), so npm refuses newer versions.
- Versions are pinned exactly (`save-exact=true`). Do not add `^` or `~`.
- Before proposing a new dependency, check `npm view <pkg> time` and `npm view <pkg> peerDependencies engines`, and ask your human. Prefer no new dependency.
- Set up with `npm ci --ignore-scripts`. Do not run `npm update` or `npm audit fix --force`.
- Known version constraints: TypeScript stays at 6.0.x (typescript-eslint does not support 7 yet); jsdom stays at 29.x (newer needs Node 24.15 or later).

## 8. Commands

```sh
npm ci --ignore-scripts   # install exactly what package-lock.json says
npm run dev               # local dev server
npm test                  # Vitest (tests/**/*.test.ts[x])
npm run lint              # ESLint + layer rules
npm run typecheck         # tsc -b
npm run build             # typecheck + production build
```

Run `npm run lint`, `npm run typecheck` and `npm test` before saying a task is done.

## 9. Code style

- Small, readable files. The report needs at least 3 short snippets that show the pattern, so prefer clear code to clever code.
- TypeScript strict mode is on, including `noUncheckedIndexedAccess`. Do not use `any`.
- Prefix unused parameters with `_`.
- Every piece of Model or ViewModel logic gets a Vitest test in the mirrored `tests/` folder.
- Errors must be visible in the UI, never only in the console.
