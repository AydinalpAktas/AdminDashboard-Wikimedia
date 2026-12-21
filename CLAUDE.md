# SENG 315 Homework III: Live Edits Dashboard (MVVM)

This file records what the group has agreed so far. Claude Code reads it automatically from the repository root. Items marked **PROPOSED** are drafts the group has not finalized yet.

Rules for AI assistants (all tools, not only Claude Code) are in AGENTS.md, imported here:

@AGENTS.md

## 1. Project summary

- Course: SENG 315 / SENG 451 Software Architecture, Fall 2026, Homework III (group of 3).
- Assigned pattern: **MVC/MVVM**. Scenario: an admin dashboard where charts update through data-bound view models, and changes in the underlying data reach the charts through data binding.
- Chosen pattern: **MVVM** (not MVC). There is no controller. Logic is split between the Model and the ViewModel.
- Deadline: **Tuesday 2026-12-22, 23:59** (LMS upload: source ZIP, report PDF, presentation PDF). Presentations are on Dec 23 and 24.
- Grading notes that affect the code:
  - Individual grades are based on **repository activity**, so each person commits their own work from their own account.
  - The UI must be deployed and stay online for **at least one week after the presentation**.
  - The live demo must show: the UI, the components, the pattern in action, an end-to-end operation, and **at least one invalid input or failed operation handled**.
  - The report needs at least 3 code snippets showing the pattern. Keep snippets short and readable.
- The report and slides are written by the students themselves. Do not generate report text.

## 2. Product idea

A live dashboard of Wikimedia edit activity, using the public **Wikimedia EventStreams** `recentchange` feed (Server-Sent Events). The browser connects to it directly, so there is no backend and no database.

- Stream URL: `https://stream.wikimedia.org/v2/stream/recentchange`
- Dashboard content (**PROPOSED**): edits per minute, bot vs. human edits, most active wikis, edit types.
- User actions (needed for the UI and error-handling requirements):
  - pause and resume the stream
  - filter by wiki and edit type
  - set an alert threshold (for example, edits per minute above N); reject negative or non-numeric values
  - show "connection lost" with a retry button
- Persistence: settings (filters, threshold) saved in `localStorage`. Edit history is not stored.

## 3. Tech stack (agreed)

| Need | Choice |
|---|---|
| UI | React + TypeScript + Vite |
| ViewModel and data binding | MobX + `mobx-react-lite` |
| Charts | Recharts |
| Validation | Zod |
| Tests | Vitest |
| Hosting | Cloudflare Workers, static assets (free plan) |

Hosting notes: `wrangler.toml` serves `dist` as static assets (single-page app). The build command (`npm ci --ignore-scripts && npm run build`) and the deploy command (`npx wrangler deploy`) are set in the Cloudflare dashboard, and the Node version comes from `.nvmrc`. Every push to `main` deploys to production. Workers is used instead of Pages because some Turkish internet providers block `pages.dev`; `workers.dev` is reachable. The free plan limits builds per month, so test locally before pushing. Check the Cloudflare dashboard for current numbers.

## 4. Architecture

```
Model (data, rules)  ->  ViewModel (chart-ready observable state, commands)  <->  View (React)
```

- **Model**: gets and validates data. Contains the `DataSource` implementations.
- **ViewModel**: plain TypeScript with MobX observables. It turns records into stats and chart series, and holds filter state, connection state and input errors. It exposes commands such as `pause()` and `setFilter()`.
- **View**: React components only. They render ViewModel state and call ViewModel commands.

Dependency rules (do not break these). Each layer talks only to its neighbour: View -> ViewModel -> Model.
1. Views never import from `model/`. They only talk to ViewModels.
2. ViewModels never import React or anything from `view/`.
3. ViewModels depend on the `DataSource` **interface**, never on a concrete class (`import type` only from `model/`).
4. Each layer owns its public interface: the Model exports `EditRecord`, `ConnectionStatus` and `DataSource`; the ViewModel exports the interface the View uses. There is no shared `contracts/` folder.

`npm run lint` enforces rules 1 to 3.

### Two data sources (permanent, not a demo-only extra)

- `LiveSource`: wraps EventStreams.
- `DemoSource`: generates realistic random records on a timer and can simulate a dropped connection.
- The app can toggle between them, and switches to demo mode automatically after a few failed reconnects, showing a visible "Demo mode" label. Agreed split: `LiveSource` (Model) does the retries and reports `"error"` with a reason once it gives up; the ViewModel then switches to demo. Demo data must never be presented as live data.
- Reasons: the deployed app must keep working for a week, ViewModel tests need predictable input, and error handling needs a failure that can be triggered on cue.

## 5. Layer interfaces (PROPOSED)

These are agreements written as text. Each owner adds them to their own layer in their own commit.

```ts
// owned by the Model, e.g. src/model/EditRecord.ts
export interface EditRecord {
  wiki: string;        // e.g. "enwiki"
  type: string;        // "edit" | "new" | "log" | "categorize" ...
  bot: boolean;
  title: string;
  user: string;
  timestamp: number;   // unix seconds
}

// owned by the Model, e.g. src/model/DataSource.ts
export type ConnectionStatus = "connecting" | "live" | "error";
export type ConnectionError = "unreachable" | "lost" | "simulated";
export type StatusCallback = (s: ConnectionStatus, error?: ConnectionError) => void;

export interface DataSource {
  start(onRecord: (r: EditRecord) => void, onStatus: StatusCallback): void;
  stop(): void;
}
```

ViewModel public surface (**PROPOSED**; owned by the ViewModel, e.g. an interface in `src/viewmodel/`; the View may use only these). Final names to be agreed:

- observables: `editsPerMinute`, `botVsHuman`, `topWikis`, `editTypes`, `status`, `isPaused`, `filter`, `threshold`, `thresholdError`, `alertActive`
- commands: `pause()`, `resume()`, `setFilter(f)`, `setThreshold(value: string)`, `retry()`, `useDemo(on: boolean)`
- suggested addition: `isDemo` (so the View can show the "Demo mode" label)
- the ViewModel should expose its own status type, so the View never needs the Model's `ConnectionStatus`

ViewModel updates (Person B, Dec 21). No change to `DashboardViewModel.ts`, so the View needs no code change:

- `alertActive` now checks the last **complete** minute, not the minute in progress (that one is still filling up, so the alert used to switch off at the start of every minute). UI text should not say "this minute".
- New records reach the charts once per second (batched), not one by one, so the charts can lag up to 1 s. Pause freezes what was shown at the last batch.
- `DashboardStore` has an optional 4th constructor argument `flushMs` (default 1000). `main.tsx` wiring is unchanged: `new DashboardStore(new LiveSource(), new DemoSource())`, then `store.start()`.



If an interface needs to change, its owner tells the other two people the same day.

## 6. Folder structure (PROPOSED)

```
src/
  model/       EditRecord, DataSource interface and implementations, validation (Zod)
  viewmodel/   ViewModel interface for the View, MobX stores
  view/        React components and pages
  main.tsx
tests/         Vitest tests, mirrored by layer
```

## 7. Work split (by layer)

| | Person A: Model | Person B: ViewModel | Person C: View |
|---|---|---|---|
| Builds | `DataSource` implementations (`DemoSource` first, then `LiveSource`), record parsing and Zod validation | MobX stores for stats, chart series, filters, connection state, pause/resume, threshold alerts, `localStorage` settings | React components, Recharts charts, filter panel, alert form, status and error banners |
| Works against | its own interface | a fake `DataSource` with fixed records | a hand-written fake ViewModel with hard-coded values |
| Tests | parsing and validation | given these records, the stats and series are X | rendering with the fake ViewModel |
| Extra | Cloudflare Workers deployment, reconnect retries in `LiveSource` | architecture diagram | repository setup, README, UI screenshots, 1-minute video |

Each person works mainly in their own folder. Everyone should read the other two layers before the presentation, since all members must be able to explain the whole app.

## 8. Timeline

| Date | Goal |
|---|---|
| Dec 18 | Agree on the layer interfaces (section 5), set up the repository |
| Dec 19 | Walking skeleton: each owner commits their interface, then one record shows on screen via `DemoSource` (AGENTS.md section 5); then connect `LiveSource` |
| Dec 20 | Features complete, error handling, deploy to Cloudflare Workers |
| Dec 21 | Testing, report sections, slides, video |
| Dec 22 | Final checks, submit before 23:59 |
| Dec 23-24 | Presentation (8 minutes including the live demo) |

## 9. Conventions for Claude Code

- Before editing, check which layer folder the task belongs to and respect the dependency rules in section 4.
- Do not change a layer's public interface (section 5) without saying so explicitly, because the neighbouring layer depends on it.
- Keep code small and readable: the report needs at least 3 short snippets that show the pattern.
- Add or update a Vitest test for any ViewModel or Model logic you write.
- Handle errors visibly in the UI: invalid threshold input, lost connection, and fallback to demo mode.
- Do not write report or slide text.
- Commits: small, frequent and on the author's own account (repository activity is graded).

## 10. Open items

- Group number, member names and student IDs (needed on the report and slides).
- Confirm the exact ViewModel surface and the dashboard charts.
- Confirm the repository host (GitHub or Azure DevOps).
