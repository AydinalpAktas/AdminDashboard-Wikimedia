import type { DataSource, StatusCallback } from "./DataSource";
import type { EditRecord } from "./EditRecord";
import { parseEditRecord } from "./parseEditRecord";

export const STREAM_URL = "https://stream.wikimedia.org/v2/stream/recentchange";

// The EventSource parts we use
export interface EventSourceLike {
  onopen: (() => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
  onerror: (() => void) | null;
  close(): void;
}

export type EventSourceFactory = (url: string) => EventSourceLike;

// Adapts the browser EventSource
const browserFactory: EventSourceFactory = (url) => {
  const es = new EventSource(url);
  const like: EventSourceLike = {
    onopen: null,
    onmessage: null,
    onerror: null,
    close: () => es.close(),
  };
  es.onopen = () => like.onopen?.();
  es.onmessage = (e: MessageEvent<string>) => like.onmessage?.({ data: e.data });
  es.onerror = () => like.onerror?.();
  return like;
};

export interface LiveSourceOptions {
  createEventSource?: EventSourceFactory; // injectable for tests
  url?: string;
  maxRetries?: number; // retries before reporting error
  retryDelayMs?: number; // wait between retries
}

// Real Wikimedia edit stream
export class LiveSource implements DataSource {
  private es: EventSourceLike | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly createEventSource: EventSourceFactory;
  private readonly url: string;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;

  constructor(options: LiveSourceOptions = {}) {
    this.createEventSource = options.createEventSource ?? browserFactory;
    this.url = options.url ?? STREAM_URL;
    this.maxRetries = options.maxRetries ?? 3;
    this.retryDelayMs = options.retryDelayMs ?? 2000;
  }

  start(onRecord: (r: EditRecord) => void, onStatus: StatusCallback): void {
    this.stop();
    let failures = 0;
    let wasLive = false;

    const connect = () => {
      onStatus("connecting");
      const es = this.createEventSource(this.url);
      this.es = es;

      // Ignore events from old connections
      const isCurrent = () => this.es === es;

      es.onopen = () => {
        if (!isCurrent()) return;
        failures = 0;
        wasLive = true;
        onStatus("live");
      };
      es.onmessage = (event) => {
        if (!isCurrent()) return;
        const record = parseEditRecord(safeJson(event.data));
        if (record) onRecord(record);
      };
      es.onerror = () => {
        if (!isCurrent()) return;
        this.closeConnection();
        // Retry a few times first
        if (failures < this.maxRetries) {
          failures++;
          this.retryTimer = setTimeout(connect, this.retryDelayMs);
          return;
        }
        // Gave up, report why
        onStatus("error", wasLive ? "lost" : "unreachable");
      };
    };

    connect();
  }

  stop(): void {
    if (this.retryTimer !== null) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.closeConnection();
  }

  private closeConnection(): void {
    if (!this.es) return;
    this.es.onopen = null;
    this.es.onmessage = null;
    this.es.onerror = null;
    this.es.close();
    this.es = null;
  }
}

// Bad JSON becomes null
function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
