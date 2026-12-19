// Fake/Temporary only for convenience
// Use npm run dev:fake to run with fake data.
import { makeAutoObservable } from "mobx";
import type {
  BotVsHuman,
  CategoryCount,
  DashboardStatus,
  DashboardViewModel,
  EditFilter,
  MinutePoint,
} from "../viewModelInterface";

// Mock ViewModel with fixed data
export class FakeDashboardViewModel implements DashboardViewModel {
  editsPerMinute: MinutePoint[] = [
    { minute: "14:00", count: 512 },
    { minute: "14:01", count: 498 },
    { minute: "14:02", count: 540 },
    { minute: "14:03", count: 601 },
    { minute: "14:04", count: 575 },
    { minute: "14:05", count: 630 },
  ];
  botVsHuman: BotVsHuman = { bot: 1240, human: 2116 };
  topWikis: CategoryCount[] = [
    { name: "enwiki", count: 980 },
    { name: "wikidatawiki", count: 870 },
    { name: "commonswiki", count: 455 },
    { name: "dewiki", count: 210 },
    { name: "frwiki", count: 188 },
  ];
  editTypes: CategoryCount[] = [
    { name: "edit", count: 2210 },
    { name: "new", count: 310 },
    { name: "log", count: 520 },
    { name: "categorize", count: 316 },
  ];

  status: DashboardStatus;
  isPaused = false;
  isDemo = false;
  filter: EditFilter = { wiki: null, type: null };

  threshold: number | null = 600;
  thresholdError: string | null = null;
  alertActive = true;

  constructor(initialStatus: DashboardStatus = "live") {
    this.status = initialStatus;
    makeAutoObservable(this);
  }

  pause() {
    this.isPaused = true;
  }
  resume() {
    this.isPaused = false;
  }
  setFilter(f: EditFilter) {
    this.filter = f;
  }
  setThreshold(value: string) {
    const n = Number(value);
    if (value.trim() === "" || !Number.isFinite(n) || n < 0) {
      this.thresholdError = "Threshold must be a non-negative number.";
      return;
    }
    this.thresholdError = null;
    this.threshold = n;
    this.alertActive = (this.editsPerMinute.at(-1)?.count ?? 0) > n;
  }
  retry() {
    this.status = "live";
  }
  useDemo(on: boolean) {
    this.isDemo = on;
  }
}
