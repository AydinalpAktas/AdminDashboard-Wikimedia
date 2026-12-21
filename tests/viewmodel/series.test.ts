import { describe, expect, it } from "vitest";
import { editsPerMinute, inWindow, WINDOW_MINUTES } from "../../src/viewmodel/series";
import { rec, T0 } from "./helpers";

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
});
