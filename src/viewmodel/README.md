ViewModel layer (Person B): MobX store, no React. See AGENTS.md, "Layer notes: ViewModel".

| File | What it is |
|---|---|
| `DashboardViewModel.ts` | The interface the View uses |
| `DashboardStore.ts` | MobX store: buffer, connection and demo fallback, pause, commands |
| `series.ts` | Pure functions that turn records into chart series (used by the store's `computed` getters) |
| `threshold.ts` | Validation of the raw threshold text |
| `settings.ts` | Load and save filter and threshold in `localStorage` (Zod, safe against corrupt data) |

Wiring (in `src/main.tsx`): `const store = new DashboardStore(new LiveSource(), new DemoSource()); store.start();`
Diagram: `docs/architecture.svg`.
