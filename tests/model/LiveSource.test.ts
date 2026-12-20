import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSource, STREAM_URL, type EventSourceLike } from "../../src/model/LiveSource";
import type { ConnectionError, ConnectionStatus } from "../../src/model/DataSource";
import type { EditRecord } from "../../src/model/EditRecord";

class FakeEventSource implements EventSourceLike {
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  constructor(public url: string) {}
  close() {
    this.closed = true;
  }
  send(data: unknown) {
    this.onmessage?.({ data: typeof data === "string" ? data : JSON.stringify(data) });
  }
}

const event = {
  wiki: "enwiki",
  type: "edit",
  bot: true,
  title: "Istanbul",
  user: "SomeBot",
  timestamp: 1766000000,
  meta: { domain: "en.wikipedia.org" },
};

function setup(maxRetries = 0) {
  const created: FakeEventSource[] = [];
  const source = new LiveSource({
    createEventSource: (url) => {
      const es = new FakeEventSource(url);
      created.push(es);
      return es;
    },
    maxRetries,
    retryDelayMs: 1000,
  });
  const records: EditRecord[] = [];
  const statuses: ConnectionStatus[] = [];
  const errors: ConnectionError[] = [];
  source.start(
    (r) => records.push(r),
    (s, e) => {
      statuses.push(s);
      if (e) errors.push(e);
    },
  );
  const es = created[0]!;
  return { source, es, created, records, statuses, errors };
}

describe("LiveSource", () => {
  it("connects to the stream URL", () => {
    const { es, statuses } = setup();
    expect(es.url).toBe(STREAM_URL);
    expect(statuses).toEqual(["connecting"]);
  });

  it("reports live when opened", () => {
    const { es, statuses } = setup();
    es.onopen?.();
    expect(statuses).toEqual(["connecting", "live"]);
  });

  it("parses valid messages into records", () => {
    const { es, records } = setup();
    es.send(event);
    expect(records).toEqual([
      { wiki: "enwiki", type: "edit", bot: true, title: "Istanbul", user: "SomeBot", timestamp: 1766000000 },
    ]);
  });

  it("drops bad JSON, invalid and canary events", () => {
    const { es, records } = setup();
    es.send("{not json");
    es.send({ ...event, bot: "yes" });
    es.send({ ...event, meta: { domain: "canary" } });
    expect(records).toHaveLength(0);
  });

  it("reports unreachable if it never opened", () => {
    const { es, statuses, errors } = setup();
    es.onerror?.();
    expect(statuses.at(-1)).toBe("error");
    expect(errors).toEqual(["unreachable"]);
    expect(es.closed).toBe(true);
  });

  it("reports lost if it was live", () => {
    const { es, errors } = setup();
    es.onopen?.();
    es.onerror?.();
    expect(errors).toEqual(["lost"]);
    expect(es.closed).toBe(true);
  });

  it("sends no callbacks after stop", () => {
    const { source, es, records, statuses } = setup();
    const { onmessage, onerror } = es;
    source.stop();
    expect(es.closed).toBe(true);
    onmessage?.({ data: JSON.stringify(event) });
    onerror?.();
    expect(es.onmessage).toBeNull();
    expect(records).toHaveLength(0);
    expect(statuses).toEqual(["connecting"]);
  });

  it("opens a new connection on restart", () => {
    const { source, created } = setup();
    source.start(() => {}, () => {});
    expect(created).toHaveLength(2);
    expect(created[0]!.closed).toBe(true);
  });
});

describe("LiveSource retries", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("retries before reporting error", () => {
    const { created, statuses, errors } = setup(2);
    created[0]!.onerror?.();
    expect(statuses).toEqual(["connecting"]); // waiting, no error yet
    vi.advanceTimersByTime(1000);
    created[1]!.onerror?.();
    vi.advanceTimersByTime(1000);
    created[2]!.onerror?.();
    expect(created).toHaveLength(3);
    expect(statuses).toEqual(["connecting", "connecting", "connecting", "error"]);
    expect(errors).toEqual(["unreachable"]);
  });

  it("recovers if a retry connects", () => {
    const { created, statuses, errors } = setup(2);
    created[0]!.onerror?.();
    vi.advanceTimersByTime(1000);
    created[1]!.onopen?.();
    expect(statuses.at(-1)).toBe("live");
    expect(errors).toHaveLength(0);
  });

  it("resets the retry count once live", () => {
    const { created, errors } = setup(1);
    created[0]!.onerror?.(); // retry 1 of 1
    vi.advanceTimersByTime(1000);
    created[1]!.onopen?.(); // live again, count reset
    created[1]!.onerror?.(); // gets a fresh retry
    vi.advanceTimersByTime(1000);
    expect(created).toHaveLength(3);
    created[2]!.onerror?.();
    expect(errors).toEqual(["lost"]); // was live earlier
  });

  it("stop cancels a pending retry", () => {
    const { source, created, statuses } = setup(2);
    created[0]!.onerror?.();
    source.stop();
    vi.advanceTimersByTime(5000);
    expect(created).toHaveLength(1);
    expect(statuses).toEqual(["connecting"]);
  });
});
