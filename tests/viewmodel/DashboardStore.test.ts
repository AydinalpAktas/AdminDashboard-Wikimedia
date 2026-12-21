import { reaction } from "mobx";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DashboardStore } from "../../src/viewmodel/DashboardStore";
import { STORAGE_KEY } from "../../src/viewmodel/settings";
import { brokenStorage, FakeDataSource, MemoryStorage, rec, T0 } from "./helpers";

function setup(storage = new MemoryStorage()) {
  const live = new FakeDataSource();
  const demo = new FakeDataSource();
  const store = new DashboardStore(live, demo, storage, 0);
  store.start();
  live.setStatus("live");
  return { live, demo, store, storage };
}

// Five fixed records over three minutes (14:00, 14:01 empty, 14:02)
const RECORDS = [
  rec({ wiki: "enwiki", type: "edit", bot: false, timestamp: T0 }),
  rec({ wiki: "enwiki", type: "edit", bot: false, timestamp: T0 + 30 }),
  rec({ wiki: "wikidatawiki", type: "edit", bot: true, timestamp: T0 + 45 }),
  rec({ wiki: "enwiki", type: "new", bot: false, timestamp: T0 + 120 }),
  rec({ wiki: "dewiki", type: "log", bot: true, timestamp: T0 + 150 }),
];

describe("series from fixed records", () => {
  it("starts empty", () => {
    const { store } = setup();
    expect(store.editsPerMinute).toEqual([]);
    expect(store.botVsHuman).toEqual({ bot: 0, human: 0 });
    expect(store.topWikis).toEqual([]);
    expect(store.editTypes).toEqual([]);
  });

  it("builds every series", () => {
    const { live, store } = setup();
    live.emit(...RECORDS);
    expect(store.editsPerMinute).toEqual([
      { minute: "14:00", count: 3 },
      { minute: "14:01", count: 0 },
      { minute: "14:02", count: 2 },
    ]);
    expect(store.botVsHuman).toEqual({ bot: 2, human: 3 });
    expect(store.topWikis).toEqual([
      { name: "enwiki", count: 3 },
      { name: "dewiki", count: 1 },
      { name: "wikidatawiki", count: 1 },
    ]);
    expect(store.editTypes).toEqual([
      { name: "edit", count: 3 },
      { name: "log", count: 1 },
      { name: "new", count: 1 },
    ]);
  });

  it("shows only the last 10 minutes", () => {
    const { live, store } = setup();
    for (let i = 0; i < 12; i++) live.emit(rec({ timestamp: T0 + 60 * i }));
    expect(store.editsPerMinute).toHaveLength(10);
    expect(store.editsPerMinute[0]).toEqual({ minute: "14:02", count: 1 });
    expect(store.editsPerMinute.at(-1)).toEqual({ minute: "14:11", count: 1 });
    expect(store.botVsHuman.human).toBe(10);
  });
});

describe("filter", () => {
  it("wiki filter narrows the line and bot chart, and the type chart, but not the wiki list", () => {
    const { live, store } = setup();
    live.emit(...RECORDS);
    store.setFilter({ wiki: "enwiki", type: null });
    expect(store.editsPerMinute.map((p) => p.count)).toEqual([2, 0, 1]);
    expect(store.botVsHuman).toEqual({ bot: 0, human: 3 });
    expect(store.editTypes).toEqual([
      { name: "edit", count: 2 },
      { name: "new", count: 1 },
    ]);
    expect(store.topWikis.map((w) => w.name)).toEqual(["enwiki", "dewiki", "wikidatawiki"]);
  });

  it("type filter narrows the line and bot chart, and the wiki chart, but not the type list", () => {
    const { live, store } = setup();
    live.emit(...RECORDS);
    store.setFilter({ wiki: null, type: "edit" });
    expect(store.editsPerMinute.map((p) => p.count)).toEqual([3, 0, 0]);
    expect(store.botVsHuman).toEqual({ bot: 1, human: 2 });
    expect(store.topWikis).toEqual([
      { name: "enwiki", count: 2 },
      { name: "wikidatawiki", count: 1 },
    ]);
    expect(store.editTypes.map((t) => t.name)).toEqual(["edit", "log", "new"]);
  });

  it("both filters together", () => {
    const { live, store } = setup();
    live.emit(...RECORDS);
    store.setFilter({ wiki: "enwiki", type: "edit" });
    expect(store.editsPerMinute.map((p) => p.count)).toEqual([2, 0, 0]);
    expect(store.botVsHuman).toEqual({ bot: 0, human: 2 });
  });
});

describe("pause and resume", () => {
  it("freezes the charts while records keep arriving, and catches up on resume", () => {
    const { live, store } = setup();
    live.emit(RECORDS[0]!, RECORDS[1]!);
    store.pause();
    expect(store.isPaused).toBe(true);
    live.emit(RECORDS[2]!, RECORDS[3]!, RECORDS[4]!);
    expect(store.botVsHuman).toEqual({ bot: 0, human: 2 });
    expect(store.status).toBe("live");
    store.resume();
    expect(store.isPaused).toBe(false);
    expect(store.botVsHuman).toEqual({ bot: 2, human: 3 });
  });
});

describe("threshold", () => {
  it.each([
    ["", "Enter a threshold"],
    ["   ", "Enter a threshold"],
    ["abc", "whole number"],
    ["12.5", "whole number"],
    ["1e3", "whole number"],
    ["-5", "negative"],
  ])("rejects %j and keeps the old threshold", (text, message) => {
    const { store } = setup();
    store.setThreshold("100");
    store.setThreshold(text);
    expect(store.thresholdError).toContain(message);
    expect(store.threshold).toBe(100);
  });

  it("accepts a number, trims it, and clears the error", () => {
    const { store } = setup();
    store.setThreshold("nope");
    store.setThreshold(" 600 ");
    expect(store.threshold).toBe(600);
    expect(store.thresholdError).toBeNull();
  });

  // 14:00 is complete (3 edits), 14:01 has only just started (1 edit)
  const ALERT_RECORDS = [
    rec({ wiki: "enwiki", timestamp: T0 }),
    rec({ wiki: "enwiki", timestamp: T0 + 20 }),
    rec({ wiki: "dewiki", timestamp: T0 + 40 }),
    rec({ wiki: "enwiki", timestamp: T0 + 65 }),
  ];

  it("alerts when the last complete minute is above the threshold", () => {
    const { live, store } = setup();
    live.emit(...ALERT_RECORDS);
    expect(store.alertActive).toBe(false); // no threshold yet
    store.setThreshold("2");
    expect(store.alertActive).toBe(true); // 3 > 2, even though 14:01 has only 1 so far
    store.setThreshold("3");
    expect(store.alertActive).toBe(false); // equal is not above
  });

  it("ignores the minute that is still filling up", () => {
    const { live, store } = setup();
    store.setThreshold("0");
    live.emit(rec({ timestamp: T0 }), rec({ timestamp: T0 + 10 })); // only 14:00 so far
    expect(store.alertActive).toBe(false);
  });

  it("follows the filtered series", () => {
    const { live, store } = setup();
    live.emit(...ALERT_RECORDS);
    store.setThreshold("1");
    store.setFilter({ wiki: "dewiki", type: null }); // 14:00 has 1 dewiki edit
    expect(store.alertActive).toBe(false);
    store.setFilter({ wiki: "enwiki", type: null }); // 14:00 has 2 enwiki edits
    expect(store.alertActive).toBe(true);
  });
});

describe("connection", () => {
  it("follows the source status", () => {
    const live = new FakeDataSource();
    const store = new DashboardStore(live, new FakeDataSource(), new MemoryStorage(), 0);
    store.start();
    expect(store.status).toBe("connecting");
    live.setStatus("live");
    expect(store.status).toBe("live");
    expect(store.isDemo).toBe(false);
  });

  it("falls back to labelled demo data when the live source gives up", () => {
    const { live, demo, store } = setup();
    live.emit(RECORDS[0]!);
    live.setStatus("error", "unreachable");
    expect(store.isDemo).toBe(true);
    expect(live.stopCount).toBeGreaterThan(0);
    expect(demo.startCount).toBe(1);
    expect(store.botVsHuman).toEqual({ bot: 0, human: 0 }); // live records are gone
    demo.setStatus("live");
    expect(store.status).toBe("live");
  });

  it("shows an error, not another fallback, when demo data drops", () => {
    const { live, demo, store } = setup();
    live.setStatus("error", "unreachable");
    demo.setStatus("live");
    demo.setStatus("error", "simulated");
    expect(store.status).toBe("error");
    expect(store.isDemo).toBe(true);
    expect(demo.startCount).toBe(1);
  });

  it("retry restarts the active source", () => {
    const { live, demo, store } = setup();
    live.setStatus("error", "unreachable");
    demo.setStatus("error", "simulated");
    store.retry();
    expect(demo.startCount).toBe(2);
    expect(store.status).toBe("connecting");
    expect(live.startCount).toBe(1);
  });

  it("useDemo switches both ways, and ignores a repeat", () => {
    const { live, demo, store } = setup();
    store.useDemo(true);
    expect(store.isDemo).toBe(true);
    expect(demo.startCount).toBe(1);
    store.useDemo(true);
    expect(demo.startCount).toBe(1);
    store.useDemo(false);
    expect(store.isDemo).toBe(false);
    expect(live.startCount).toBe(2);
  });

  it("ignores late callbacks from a source it already left", () => {
    const live = new FakeDataSource(true); // keeps calling back after stop()
    const demo = new FakeDataSource();
    const store = new DashboardStore(live, demo, new MemoryStorage(), 0);
    store.start();
    store.useDemo(true);
    demo.setStatus("live");
    live.emit(RECORDS[0]!);
    live.setStatus("error", "lost");
    expect(store.botVsHuman).toEqual({ bot: 0, human: 0 });
    expect(store.status).toBe("live");
    expect(demo.startCount).toBe(1);
  });

  it("unpauses when the source changes", () => {
    const { store } = setup();
    store.pause();
    store.useDemo(true);
    expect(store.isPaused).toBe(false);
  });

  it("dispose stops the source", () => {
    const { live, store } = setup();
    store.dispose();
    expect(live.stopCount).toBe(1);
  });
});

describe("batching", () => {
  function batched() {
    vi.useFakeTimers();
    const live = new FakeDataSource();
    const demo = new FakeDataSource();
    const store = new DashboardStore(live, demo, new MemoryStorage(), 1000);
    store.start();
    return { live, demo, store };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows new records once per flush, not one by one", () => {
    const { live, store } = batched();
    const seen = vi.fn();
    const stop = reaction(() => store.botVsHuman.human, seen);
    live.emit(...RECORDS);
    expect(store.botVsHuman).toEqual({ bot: 0, human: 0 }); // not flushed yet
    vi.advanceTimersByTime(1000);
    expect(store.botVsHuman).toEqual({ bot: 2, human: 3 });
    expect(seen).toHaveBeenCalledTimes(1); // one update for five records
    stop();
    store.dispose();
  });

  it("drops records not yet flushed when the source changes", () => {
    const { live, store } = batched();
    live.emit(RECORDS[0]!);
    store.useDemo(true);
    vi.advanceTimersByTime(1000);
    expect(store.botVsHuman).toEqual({ bot: 0, human: 0 });
    store.dispose();
  });

  it("dispose stops the timer", () => {
    const { store } = batched();
    store.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("data binding", () => {
  it("notifies observers when a record arrives", () => {
    const { live, store } = setup();
    const seen = vi.fn();
    const stop = reaction(() => store.botVsHuman.human, seen);
    live.emit(rec());
    expect(seen).toHaveBeenCalledWith(1, 0, expect.anything());
    stop();
  });
});

describe("settings in localStorage", () => {
  it("saves the filter and threshold, and a new store loads them", () => {
    const { store, storage } = setup();
    store.setFilter({ wiki: "dewiki", type: "log" });
    store.setThreshold("250");
    const again = new DashboardStore(new FakeDataSource(), new FakeDataSource(), storage);
    expect(again.filter).toEqual({ wiki: "dewiki", type: "log" });
    expect(again.threshold).toBe(250);
  });

  it("does not overwrite saved settings with invalid input", () => {
    const { store, storage } = setup();
    store.setThreshold("250");
    store.setThreshold("-1");
    expect(JSON.parse(storage.data.get(STORAGE_KEY)!).threshold).toBe(250);
  });

  it.each([
    ["not json {", "corrupt JSON"],
    ['{"filter":{"wiki":1,"type":null},"threshold":5}', "wrong types"],
    ['{"filter":{"wiki":null,"type":null},"threshold":-3}', "negative threshold"],
    ['{"threshold":5}', "missing filter"],
  ])("falls back to defaults for %s (%s)", (raw) => {
    const storage = new MemoryStorage();
    storage.data.set(STORAGE_KEY, raw);
    const store = new DashboardStore(new FakeDataSource(), new FakeDataSource(), storage);
    expect(store.filter).toEqual({ wiki: null, type: null });
    expect(store.threshold).toBeNull();
  });

  it("works when localStorage is blocked", () => {
    const store = new DashboardStore(new FakeDataSource(), new FakeDataSource(), brokenStorage);
    expect(store.threshold).toBeNull();
    expect(() => store.setThreshold("10")).not.toThrow();
    expect(store.threshold).toBe(10);
  });
});
