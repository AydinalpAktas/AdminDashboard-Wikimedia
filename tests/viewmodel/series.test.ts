import { describe, expect, it } from "vitest";
import { editsPerMinute, editTypes, inWindow, topWikis, TOP_N, WINDOW_MINUTES }
  from "../../src/viewmodel/series";import { rec, T0 } from "./helpers";

const ALL = { wiki: null, type: null };

describe("series", () => {
  it("inWindow keeps only the last WINDOW_MINUTES minutes before the newest record", () => {
    const old = rec({ timestamp: T0 - 3600 });
    const edge = rec({ timestamp: T0 + 60 }); // 9 minutes before the newest
    const newest = rec({ timestamp: T0 + 60 * WINDOW_MINUTES });
    expect(inWindow([old, edge, newest])).toEqual([edge, newest]);
  });

  it("editsPerMinute fills empty minutes with 0", () => {
    const points = editsPerMinute([rec({ timestamp: T0 }), rec({ timestamp: T0 + 180 })], ALL);
    expect(points.map((p) => p.count)).toEqual([1, 0, 0, 1]);
  });

  it("editsPerMinute is empty without records", () => {
    expect(editsPerMinute([], ALL)).toEqual([]);
  });
  it("editsPerMinute handles a large buffer", () => {
    const many = Array.from({ length: 200_000 }, (_, i) => rec({ timestamp: T0 + (i % 600) }));
    expect(editsPerMinute(many, ALL)).toHaveLength(10);
  });
});

describe("selected filter stays in its list", () => {
  const records = Array.from({ length: TOP_N + 1 }, (_, i) =>
    Array.from({ length: TOP_N + 1 - i }, () => rec({ wiki: `w${i}` })),
  ).flat();

  it("adds the selected wiki with its count when it is outside the top N", () => {
    const list = topWikis(records, { wiki: "w10", type: null });
    expect(list).toHaveLength(TOP_N + 1);
    expect(list.at(-1)).toEqual({ name: "w10", count: 1 });
  });

  it("adds a selected wiki with no edits as 0 (e.g. a saved filter on page load)", () => {
    expect(topWikis([], { wiki: "dewiki", type: null })).toEqual([{ name: "dewiki", count: 0 }]);
  });

  it("does not add anything when the selected wiki is already listed", () => {
    expect(topWikis(records, { wiki: "w0", type: null })).toHaveLength(TOP_N);
  });

  it("keeps the selected edit type too", () => {
    const list = editTypes([rec({ type: "edit" })], { wiki: null, type: "log" });
    expect(list).toEqual([
      { name: "edit", count: 1 },
      { name: "log", count: 0 },
    ]);
  });
});
