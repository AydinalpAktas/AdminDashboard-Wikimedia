import { describe, expect, it } from "vitest";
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

function setup() {
  const created: FakeEventSource[] = [];
  const source = new LiveSource((url) => {
    const es = new FakeEventSource(url);
    created.push(es);
    return es;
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
