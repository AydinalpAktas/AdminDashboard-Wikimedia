# Live Edits Dashboard (MVVM)

SENG 315 Homework III. A live dashboard of Wikimedia edit activity built with the **MVVM** pattern. The browser reads the public [Wikimedia EventStreams](https://stream.wikimedia.org/v2/stream/recentchange) `recentchange` feed directly, so there is no backend and no database.

## Features

- Charts: edits per minute, bot vs. human edits, most active wikis, edit types.
- Pause and resume: pausing freezes the charts while records keep arriving in the background.
- Filters by wiki and edit type.
- Alert threshold on edits per minute. Empty, non-numeric or negative input is rejected with an error message.
- Connection status with a Retry button when the connection fails.
- Demo mode: generated data with a visible "Demo mode" label. It can be switched on by hand, and the app switches to it automatically when the live stream cannot be reached.
- Filters and threshold are saved in `localStorage`. Edit history is not stored.

## Run it

Requires Node 24 and npm 11.10 or later (for the `min-release-age` setting in `.npmrc`).

```sh
npm ci --ignore-scripts  # install exact versions from package-lock.json
npm run dev        # start the app locally
npm run dev:fake   # the View with a hand-written fake ViewModel (for View work)
npm test           # Vitest
npm run lint       # ESLint, including the MVVM layer rules
npm run typecheck  # tsc -b
npm run build      # type-check and production build into dist/
```

Using an AI assistant? Point it to [AGENTS.md](AGENTS.md) first.

## Architecture

![System architecture](docs/admindash2.drawio.svg)

```
Dependencies (who imports whom):   View  ->  ViewModel  ->  Model
Data flow:                         View  <->  ViewModel  <->  Model
```

- Model -> ViewModel: records and connection status, through callbacks.
- ViewModel -> Model: `start()` and `stop()` on a `DataSource`.
- ViewModel -> View: chart-ready observable state, through MobX data binding.
- View -> ViewModel: commands such as `pause()`, `setFilter()`, `setThreshold()`, `retry()`.

| Folder | Layer | Contents |
|---|---|---|
| `src/model/` | Model | `EditRecord` and `DataSource` interfaces, `LiveSource`, `DemoSource`, Zod validation |
| `src/viewmodel/` | ViewModel | Interface for the View (`DashboardViewModel`), MobX store (`DashboardStore`), chart series, threshold and settings |
| `src/view/` | View | React components and Recharts charts (`observer` from `mobx-react-lite`) |
| `src/main.tsx` | composition root | Creates the sources, injects them into the ViewModel, renders the View |
| `tests/` | | Vitest tests, mirrored by layer |

Each layer owns the interface it offers to the layer above. `npm run lint` (`eslint.config.js`) enforces:

1. `view/` never imports from `model/`.
2. `viewmodel/` never imports React or `view/`, and uses only `import type` from `model/` (interfaces, not concrete classes). It gets its `DataSource`s through its constructor.
3. `model/` never imports from upper layers.

## Connection handling and demo mode

- `LiveSource` retries a failed connection by itself (3 times, 2 s apart) and reports an error only when it gives up, with a reason: `unreachable` (never connected) or `lost` (was live, then dropped).
- On that error the ViewModel switches to `DemoSource` and shows the "Demo mode" label. Demo data is never presented as live.
- **Shift+D** simulates a dropped connection while demo data is shown (for showing error handling in the live demo). It is ignored while typing in a field.

## Dependencies

All versions are pinned exactly, and every version was at least 3 days old when added. `.npmrc` sets `min-release-age=3` so npm refuses newer versions (including transitive ones), and `save-exact=true` so new dependencies are pinned too. Use `npm ci --ignore-scripts`, not `npm install`, when setting up.

## Deployment

Cloudflare Workers (static assets), on a `*.workers.dev` URL. `wrangler.toml` serves `dist` as static assets (single-page app). The build command (`npm ci --ignore-scripts && npm run build`) and the deploy command (`npx wrangler deploy`) are set in the Cloudflare dashboard, and the Node version comes from `.nvmrc`. Every push to `main` deploys to production. Workers is used instead of Pages because some Turkish internet providers block `pages.dev`; `workers.dev` is reachable.
