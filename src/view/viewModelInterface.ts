// Temporary copy until ViewModel's interface

export type DashboardStatus = "connecting" | "live" | "error";

// null means all
export interface EditFilter {
  wiki: string | null;
  type: string | null;
}

// Edits per minute point
export interface MinutePoint {
  minute: string;
  count: number;
}

// Categorical chart (top wikis, edit types)
export interface CategoryCount {
  name: string;
  count: number;
}

export interface BotVsHuman {
  bot: number;
  human: number;
}

export interface DashboardViewModel {
  readonly editsPerMinute: readonly MinutePoint[];
  readonly botVsHuman: BotVsHuman;
  readonly topWikis: readonly CategoryCount[];
  readonly editTypes: readonly CategoryCount[];

  readonly status: DashboardStatus;
  readonly isPaused: boolean;
  readonly isDemo: boolean;
  readonly filter: EditFilter;

  readonly threshold: number | null;
  readonly thresholdError: string | null;
  readonly alertActive: boolean;

  pause(): void;
  resume(): void;
  setFilter(f: EditFilter): void;
  setThreshold(value: string): void; // Raw text, ViewModel validates and sets error
  retry(): void;
  useDemo(on: boolean): void;
}
