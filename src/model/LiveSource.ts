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

// Real Wikimedia edit stream
export class LiveSource implements DataSource {
  private es: EventSourceLike | null = null;

  constructor(
    private readonly createEventSource: EventSourceFactory = browserFactory,
    private readonly url: string = STREAM_URL,
  ) {}

  start(onRecord: (r: EditRecord) => void, onStatus: StatusCallback): void {
    this.stop();
    onStatus("connecting");
    const es = this.createEventSource(this.url);
    this.es = es;
    let opened = false;

    // Ignore events from old connections
    const isCurrent = () => this.es === es;

    es.onopen = () => {
      if (!isCurrent()) return;
      opened = true;
      onStatus("live");
    };
    es.onmessage = (event) => {
      if (!isCurrent()) return;
      const record = parseEditRecord(safeJson(event.data));
      if (record) onRecord(record);
    };
    es.onerror = () => {
      if (!isCurrent()) return;
      // ViewModel decides on retry
      this.stop();
      // Never opened means unreachable
      onStatus("error", opened ? "lost" : "unreachable");
    };
  }

  stop(): void {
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
