// Shared test doubles for the ViewModel tests (not a test file itself)
import type { ConnectionError, ConnectionStatus, DataSource, StatusCallback } from "../../src/model/DataSource";
import type { EditRecord } from "../../src/model/EditRecord";
import type { SettingsStorage } from "../../src/viewmodel/settings";

// 2026-12-21 14:00:00 UTC, so minute labels are "14:00", "14:01", ...
export const T0 = Date.UTC(2026, 11, 21, 14, 0, 0) / 1000;

export const rec = (o: Partial<EditRecord> = {}): EditRecord => ({
  wiki: "enwiki",
  type: "edit",
  bot: false,
  title: "Main Page",
  user: "Alice",
  timestamp: T0,
  ...o,
});

// A DataSource the test drives by hand. `leaky` keeps its callbacks after stop(), like a buggy source.
export class FakeDataSource implements DataSource {
  startCount = 0;
  stopCount = 0;
  private onRecord: ((r: EditRecord) => void) | null = null;
  private onStatus: StatusCallback | null = null;

  constructor(private readonly leaky = false) {}

  start(onRecord: (r: EditRecord) => void, onStatus: StatusCallback): void {
    this.startCount++;
    this.onRecord = onRecord;
    this.onStatus = onStatus;
  }

  stop(): void {
    this.stopCount++;
    if (!this.leaky) {
      this.onRecord = null;
      this.onStatus = null;
    }
  }

  emit(...records: EditRecord[]): void {
    for (const r of records) this.onRecord?.(r);
  }

  setStatus(s: ConnectionStatus, error?: ConnectionError): void {
    this.onStatus?.(s, error);
  }
}

export class MemoryStorage implements SettingsStorage {
  readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

// Storage that always fails, like a blocked or full localStorage
export const brokenStorage: SettingsStorage = {
  getItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("full");
  },
};
