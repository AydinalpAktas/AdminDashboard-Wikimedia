ViewModel layer (Person B): MobX store, no React. See AGENTS.md, "Layer notes: ViewModel".

| File | What it is |
|---|---|
| `DashboardViewModel.ts` | The interface the View uses |
| `DashboardStore.ts` | MobX store: buffer, batching, connection and demo fallback, pause, commands |
| `series.ts` | Pure functions that turn records into chart series (used by the store's `computed` getters) |
| `threshold.ts` | Validation of the raw threshold text |
| `settings.ts` | Load and save filter and threshold in `localStorage` (Zod, safe against corrupt data) |

Wiring (in `src/main.tsx`): `const store = new DashboardStore(new LiveSource(), new DemoSource()); store.start();`
Diagram: `docs/architecture.svg`.

Behaviour worth knowing:

- New records reach the charts once per second (batched), because the live stream sends many per second.
- `alertActive` uses the last complete minute, not the minute still filling up.
- Pause freezes the charts; data keeps arriving and shows on resume.

