import { makeAutoObservable, observableRef, observableShallow } from "mobx";
import type { DataSource } from "../model/DataSource";
import type { EditRecord } from "../model/EditRecord";
import type {
  BotVsHuman,
  CategoryCount,
  DashboardStatus,
  DashboardViewModel,
  EditFilter,
  MinutePoint,
} from "./DashboardViewModel";
import * as series from "./series";
import { browserStorage, loadSettings, saveSettings, type SettingsStorage } from "./settings";
import { parseThreshold } from "./threshold";


// Keys that makeAutoObservable is told about below
type Internal = "live" | "demo" | "storage" | "flushMs" | "active" | "records" | "frozen" | "pending" | "timer";

// The ViewModel: raw records in, chart-ready observable state out.
// Data flow: DataSource callback -> handleRecord (action) -> `records` -> computed getters -> View re-renders.
export class DashboardStore implements DashboardViewModel {
  status: DashboardStatus = "connecting";
  isPaused = false;
  isDemo = false;
  filter: EditFilter;
  threshold: number | null;
  thresholdError: string | null = null;

  private records: EditRecord[] = []; // last few minutes of edits, newest last
  private frozen: EditRecord[] | null = null; // copy of `records` taken at pause()
  private active: DataSource | null = null; // source we are listening to right now
  private pending: EditRecord[] = []; // arrived since the last flush, not observable
  private timer: ReturnType<typeof setInterval> | null = null;

  // flushMs: how often new records reach the charts. The live stream sends many
  // records per second, and redrawing on each one would be slow. 0 = at once (tests).
  constructor(
    private readonly live: DataSource,
    private readonly demo: DataSource,
    private readonly storage: SettingsStorage | null = browserStorage(),
    private readonly flushMs = 1000,
  ) {
    const saved = loadSettings(storage);
    this.filter = saved.filter;
    this.threshold = saved.threshold;
    makeAutoObservable<DashboardStore, Internal>(this, {
      live: false,
      demo: false,
      storage: false,
      flushMs: false,
      active: false,
      pending: false,
      timer: false,
      records: observableShallow, // reacts to push/replace, does not wrap every record
      frozen: observableRef,
    });
  }

  // ---- chart series: derived, never stored ----

// Pause means "freeze the display": records keep arriving, the charts keep showing the snapshot.
  // Switching source (also the automatic fallback to demo) un-pauses, since the old snapshot is gone.  
  private get shown(): EditRecord[] {
    return series.inWindow(this.frozen ?? this.records);
  }

  get editsPerMinute(): readonly MinutePoint[] {
    return series.editsPerMinute(this.shown, this.filter);
  }

  get botVsHuman(): BotVsHuman {
    return series.botVsHuman(this.shown, this.filter);
  }

  get topWikis(): readonly CategoryCount[] {
    return series.topWikis(this.shown, this.filter);
  }

  get editTypes(): readonly CategoryCount[] {
    return series.editTypes(this.shown, this.filter);
  }

  // Last COMPLETE minute is above the threshold. The newest minute is still filling up,
  // so using it would switch the alert off at the start of every minute.
  get alertActive(): boolean {
    return this.threshold !== null && (this.editsPerMinute.at(-2)?.count ?? 0) > this.threshold;
  }

  // ---- connection ----

  start(): void {
    this.connect(this.live, false);
  }

  dispose(): void {
    this.active?.stop();
    this.active = null;
    this.stopTimer();
  }

  // Restart whatever we are connected to. To get back to live data after a fallback, use useDemo(false)
  retry(): void {
    this.connect(this.isDemo ? this.demo : this.live, this.isDemo);
  }

  useDemo(on: boolean): void {
    if (on !== this.isDemo) this.connect(on ? this.demo : this.live, on);
  }

  // Switching source clears the buffer, so demo data is never mixed into live charts
  private connect(source: DataSource, isDemo: boolean): void {
    this.active?.stop();
    this.active = source;
    this.isDemo = isDemo;
    this.status = "connecting";
    this.records = [];
    this.pending = [];
    this.frozen = null;
    this.isPaused = false;
    this.stopTimer();
    if (this.flushMs > 0) this.timer = setInterval(() => this.flush(), this.flushMs);
    // Ignore callbacks from a source we already left
    source.start(
      (r) => this.active === source && this.handleRecord(r),
      (s) => this.active === source && this.handleStatus(s),
    );
  }

  private stopTimer(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  private handleRecord(r: EditRecord): void {
    this.pending.push(r);
    if (this.flushMs === 0) this.flush();
  }

  // One observable change per batch, so the charts recompute once per batch
  private flush(): void {
    if (this.pending.length === 0) return;
    const all = [...this.records, ...this.pending];
    this.pending = [];
    // Memory only: the charts already cut to the window
    let newest = -Infinity;
    for (const r of all) newest = Math.max(newest, series.minuteOf(r));
    const cutoff = newest - series.WINDOW_MINUTES;
    this.records = all.filter((x) => series.minuteOf(x) > cutoff);
  }

  private handleStatus(s: DashboardStatus): void {
    // The live source already retried by itself. Give up on it and show demo data (labelled).
    if (s === "error" && !this.isDemo) {
      this.connect(this.demo, true);
      return;
    }
    this.status = s;
  }

  // ---- commands ----

  pause(): void {
    if (this.isPaused) return;
    this.frozen = [...this.records];
    this.isPaused = true;
  }

  resume(): void {
    this.frozen = null;
    this.isPaused = false;
  }

  setFilter(f: EditFilter): void {
    this.filter = { wiki: f.wiki, type: f.type };
    this.save();
  }

  // Takes the raw text. Bad input sets the error and keeps the old threshold.
  setThreshold(text: string): void {
    const result = parseThreshold(text);
    if (!result.ok) {
      this.thresholdError = result.error;
      return;
    }
    this.thresholdError = null;
    this.threshold = result.value;
    this.save();
  }

  private save(): void {
    saveSettings(this.storage, { filter: this.filter, threshold: this.threshold });
  }
}

