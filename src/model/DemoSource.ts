import type { ConnectionStatus, DataSource } from "./DataSource";
import type { EditRecord } from "./EditRecord";

export interface DemoSourceOptions {
  tickMs?: number; // time between batches
  maxPerTick?: number; // records per batch, at most
  random?: () => number; // injectable for tests
}

// Weighted toward the big wikis
const WIKIS = ["enwiki", "enwiki", "enwiki", "wikidatawiki", "wikidatawiki", "commonswiki", "dewiki", "frwiki"];
const TYPES = ["edit", "edit", "edit", "edit", "new", "log", "categorize"];
const TITLES = ["Main Page", "Ada Lovelace", "Istanbul", "Software architecture", "Q42", "Turing machine"];
const USERS = ["Alice", "Bob", "Deniz", "Elif", "Mert"];
const BOT_RATIO = 0.3;

// Fake stream for demo and tests
export class DemoSource implements DataSource {
  private timer: ReturnType<typeof setInterval> | null = null;
  private onRecord: ((r: EditRecord) => void) | null = null;
  private onStatus: ((s: ConnectionStatus) => void) | null = null;
  private readonly tickMs: number;
  private readonly maxPerTick: number;
  private readonly random: () => number;

  constructor(options: DemoSourceOptions = {}) {
    this.tickMs = options.tickMs ?? 1000;
    this.maxPerTick = options.maxPerTick ?? 5;
    this.random = options.random ?? Math.random;
  }

  start(onRecord: (r: EditRecord) => void, onStatus: (s: ConnectionStatus) => void): void {
    this.stop();
    this.onRecord = onRecord;
    this.onStatus = onStatus;
    onStatus("connecting");
    onStatus("live");
    this.timer = setInterval(() => this.tick(), this.tickMs);
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.onRecord = null;
    this.onStatus = null;
  }

  // Fake a dropped connection
  simulateDrop(): void {
    const onStatus = this.onStatus;
    this.stop();
    onStatus?.("error");
  }

  private tick(): void {
    const count = 1 + Math.floor(this.random() * this.maxPerTick);
    for (let i = 0; i < count; i++) this.onRecord?.(this.makeRecord());
  }

  private makeRecord(): EditRecord {
    const bot = this.random() < BOT_RATIO;
    return {
      wiki: this.pick(WIKIS),
      type: this.pick(TYPES),
      bot,
      title: this.pick(TITLES),
      user: bot ? "DemoBot" : this.pick(USERS),
      timestamp: Math.floor(Date.now() / 1000),
    };
  }

  private pick(list: readonly string[]): string {
    return list[Math.floor(this.random() * list.length)] ?? list[0] ?? "";
  }
}
