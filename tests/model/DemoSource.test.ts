import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoSource } from "../../src/model/DemoSource";
import type { ConnectionStatus } from "../../src/model/DataSource";
import type { EditRecord } from "../../src/model/EditRecord";

function setup(random = () => 0.5) {
  const records: EditRecord[] = [];
  const statuses: ConnectionStatus[] = [];
  const source = new DemoSource({ tickMs: 1000, maxPerTick: 3, random });
  source.start(
    (r) => records.push(r),
    (s) => statuses.push(s),
  );
  return { source, records, statuses };
}

describe("DemoSource", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("reports connecting then live", () => {
    const { statuses } = setup();
    expect(statuses).toEqual(["connecting", "live"]);
  });

  it("emits records on each tick", () => {
    const { records } = setup(() => 0);
    expect(records).toHaveLength(0);
    vi.advanceTimersByTime(1000);
    expect(records).toHaveLength(1); // random 0 -> 1 record
    vi.advanceTimersByTime(2000);
    expect(records).toHaveLength(3);
  });

  it("emits well-formed records", () => {
    const { records } = setup(Math.random);
    vi.advanceTimersByTime(5000);
    expect(records.length).toBeGreaterThan(0);
    for (const r of records) {
      expect(r.wiki).not.toBe("");
      expect(r.type).not.toBe("");
      expect(typeof r.bot).toBe("boolean");
      expect(Number.isInteger(r.timestamp)).toBe(true);
    }
  });

  it("simulateDrop reports a simulated error and stops", () => {
    const records: EditRecord[] = [];
    const calls: unknown[][] = [];
    const source = new DemoSource();
    source.start((r) => records.push(r), (...args) => calls.push(args));
    source.simulateDrop();
    expect(calls.at(-1)).toEqual(["error", "simulated"]);
    vi.advanceTimersByTime(5000);
    expect(records).toHaveLength(0);
  });

  it("sends no callbacks after stop", () => {
    const { source, records, statuses } = setup();
    source.stop();
    vi.advanceTimersByTime(5000);
    source.simulateDrop();
    expect(records).toHaveLength(0);
    expect(statuses).toEqual(["connecting", "live"]);
  });

  it("can start again after a drop", () => {
    const { source, statuses } = setup();
    source.simulateDrop();
    const records: EditRecord[] = [];
    source.start((r) => records.push(r), (s) => statuses.push(s));
    vi.advanceTimersByTime(1000);
    expect(statuses.at(-1)).toBe("live");
    expect(records.length).toBeGreaterThan(0);
  });
});
