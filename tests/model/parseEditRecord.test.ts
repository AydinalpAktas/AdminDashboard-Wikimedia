import { describe, expect, it } from "vitest";
import { parseEditRecord } from "../../src/model/parseEditRecord";

const valid = {
  wiki: "enwiki",
  type: "edit",
  bot: false,
  title: "Ada Lovelace",
  user: "Alice",
  timestamp: 1766000000,
  meta: { domain: "en.wikipedia.org" },
  extra: "ignored",
};

describe("parseEditRecord", () => {
  it("maps a valid event to a record", () => {
    expect(parseEditRecord(valid)).toEqual({
      wiki: "enwiki",
      type: "edit",
      bot: false,
      title: "Ada Lovelace",
      user: "Alice",
      timestamp: 1766000000,
    });
  });

  it("returns null when a field is missing", () => {
    const { wiki: _wiki, ...noWiki } = valid;
    expect(parseEditRecord(noWiki)).toBeNull();
  });

  it("returns null when a field has the wrong type", () => {
    expect(parseEditRecord({ ...valid, bot: "yes" })).toBeNull();
    expect(parseEditRecord({ ...valid, timestamp: "now" })).toBeNull();
  });

  it("returns null for non-objects", () => {
    expect(parseEditRecord(null)).toBeNull();
    expect(parseEditRecord("hello")).toBeNull();
    expect(parseEditRecord(42)).toBeNull();
  });

  it("skips canary events", () => {
    expect(parseEditRecord({ ...valid, meta: { domain: "canary" } })).toBeNull();
  });
});
