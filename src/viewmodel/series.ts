// Pure functions: records in, chart-ready series out.
// The store calls these from `computed` getters, so they stay easy to test.
import type { EditRecord } from "../model/EditRecord";
import type { BotVsHuman, CategoryCount, EditFilter, MinutePoint } from "./DashboardViewModel";

export const WINDOW_MINUTES = 10; // how much history the charts show
export const TOP_N = 10; // rows in the "top wikis" chart

export const minuteOf = (r: EditRecord): number => Math.floor(r.timestamp / 60);

// "14:05" (UTC), so labels do not depend on the viewer's time zone
const label = (minute: number): string => new Date(minute * 60_000).toISOString().slice(11, 16);

// Keep only the last WINDOW_MINUTES minutes, counted back from the newest record
export function inWindow(records: readonly EditRecord[]): EditRecord[] {
  let newest = -Infinity;
  for (const r of records) newest = Math.max(newest, minuteOf(r));
  return records.filter((r) => minuteOf(r) > newest - WINDOW_MINUTES);
}

export function applyFilter(records: readonly EditRecord[], f: EditFilter): EditRecord[] {
  return records.filter((r) => (f.wiki === null || r.wiki === f.wiki) && (f.type === null || r.type === f.type));
}

// One point per minute, empty minutes are 0. The time axis comes from ALL records,
// so a narrow filter does not shorten the line.
export function editsPerMinute(records: readonly EditRecord[], f: EditFilter): MinutePoint[] {
  if (records.length === 0) return [];
  const counts = new Map<number, number>();
  for (const r of applyFilter(records, f)) counts.set(minuteOf(r), (counts.get(minuteOf(r)) ?? 0) + 1);
 // A loop, not Math.min(...list): spreading a big list can throw in some browsers
  let first = Infinity;
  let last = -Infinity;
  for (const r of records) {
    first = Math.min(first, minuteOf(r));
    last = Math.max(last, minuteOf(r));
  }  const points: MinutePoint[] = [];
  for (let m = first; m <= last; m++) {
    points.push({ minute: label(m), count: counts.get(m) ?? 0 });
  }
  return points;
}

export function botVsHuman(records: readonly EditRecord[], f: EditFilter): BotVsHuman {
  const result = { bot: 0, human: 0 };
  for (const r of applyFilter(records, f)) {
    if (r.bot) result.bot++;
    else result.human++;
  }
  return result;
}

// Biggest first, ties by name so the order never flickers
function countBy(records: readonly EditRecord[], key: (r: EditRecord) => string): CategoryCount[] {
  const counts = new Map<string, number>();
  for (const r of records) counts.set(key(r), (counts.get(key(r)) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
function keepSelected(shown: CategoryCount[], all: CategoryCount[], selected: string | null): CategoryCount[] {
  if (selected === null || shown.some((c) => c.name === selected)) return shown;
  return [...shown, all.find((c) => c.name === selected) ?? { name: selected, count: 0 }];
}
// The wiki and type charts feed the filter dropdowns, so each one ignores its own filter.
// Otherwise picking "enwiki" would leave only "enwiki" in the wiki list.
export function topWikis(records: readonly EditRecord[], f: EditFilter): CategoryCount[] {
  const all = countBy(applyFilter(records, { wiki: null, type: f.type }), (r) => r.wiki);
  return keepSelected(all.slice(0, TOP_N), all, f.wiki);
}

export function editTypes(records: readonly EditRecord[], f: EditFilter): CategoryCount[] {
const all = countBy(applyFilter(records, { wiki: f.wiki, type: null }), (r) => r.type);
  return keepSelected(all, all, f.type);
}
