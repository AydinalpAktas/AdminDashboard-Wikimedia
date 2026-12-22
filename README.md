# Live Edits Dashboard (MVVM)

SENG 315 Homework III. A live dashboard of Wikimedia edit activity built with the **MVVM** pattern. The browser reads the public [Wikimedia EventStreams](https://stream.wikimedia.org/v2/stream/recentchange) `recentchange` feed directly, so there is no backend.

## Run it

Requires Node 24 and npm 11.10 or later (for the `min-release-age` setting in `.npmrc`).

```sh
npm ci --ignore-scripts  # install exact versions from package-lock.json
npm run dev       # start the app locally
npm run dev:fake  # the View with its hand-written fake ViewModel (until the real one is connected)
npm test          # Vitest
npm run lint      # ESLint, including the MVVM layer rules
npm run build     # type-check and production build into dist/
```

Using an AI assistant? Point it to [AGENTS.md](AGENTS.md) first.

## Architecture

```
![System architecture](docs/admindash2.drawio.svg)
Model (data, rules)  ->  ViewModel (chart-ready observable state, commands)  <->  View (React)
```

| Folder | Layer | Contents |
|---|---|---|
| `src/model/` | Model | `EditRecord` and `DataSource` interfaces, `LiveSource`, `DemoSource`, Zod validation |
| `src/viewmodel/` | ViewModel | Interface for the View, MobX store |
| `src/view/` | View | React components and Recharts charts (`observer` from `mobx-react-lite`) |
| `src/main.tsx` | composition root | Creates the sources, injects them into the ViewModel, renders the View |
| `tests/` | | Vitest tests, mirrored by layer |

Each layer talks only to its neighbour (View -> ViewModel -> Model). Each layer owns the interface it offers to the layer above. `npm run lint` (`eslint.config.js`) enforces:

1. `view/` never imports from `model/`.
2. `viewmodel/` never imports React or `view/`, and uses only `import type` from `model/` (interfaces, not concrete classes). It gets its `DataSource`s through its constructor.
3. `model/` never imports from upper layers.

## Dependencies

All versions are pinned exactly, and every version was at least 3 days old when added. `.npmrc` sets `min-release-age=3` so npm refuses newer versions (including transitive ones), and `save-exact=true` so new dependencies are pinned too. Use `npm ci --ignore-scripts`, not `npm install`, when setting up.

## Deployment

Netlify, configured in `netlify.toml`. Deploy previews for testing; production deploys only when needed (the free plan is credit-based).
