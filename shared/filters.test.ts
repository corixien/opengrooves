import { describe, expect, it } from "vitest";
import { matchGrooves, type GrooveFilter } from "./filters";
import type { Groove } from "./groove";

const base: GrooveFilter = { q: "", tags: [], focus: [], difficulty: "", minBpm: "", maxBpm: "", minBars: "", maxBars: "", sort: "new" };
const g = (o: Partial<Groove> & { id: string }): Groove => ({
  title: "Groove",
  author: "",
  description: "",
  tags: [],
  difficulty: "beginner",
  focus: [],
  bpm: 100,
  bars: [{ beats: 4, den: 4, triplet: false, rows: {} } as Groove["bars"][number]],
  createdAt: "2026-01-01T00:00:00.000Z",
  plays: 0,
  likes: 0,
  forks: 0,
  forkOf: null,
  ...o,
});

const items = [
  g({ id: "a", title: "Rock Beat", tags: ["rock"], bpm: 120, createdAt: "2026-01-02T00:00:00.000Z", likes: 1 }),
  g({ id: "b", title: "Samba", author: "Opengrooves", tags: ["latin", "shuffle"], bpm: 90, createdAt: "2026-01-03T00:00:00.000Z", plays: 5 }),
  g({ id: "c", title: "Funk fill", description: "with rock feel", focus: ["fills"], difficulty: "advanced", bpm: 140, likes: 9 }),
];

describe("matchGrooves", () => {
  it("searches title, author and description case-insensitively", () => {
    expect(matchGrooves(items, { ...base, q: "ROCK" }).map((x) => x.id)).toEqual(["a", "c"]);
    expect(matchGrooves(items, { ...base, q: "opengrooves" }).map((x) => x.id)).toEqual(["b"]);
  });
  it("requires every selected tag and focus", () => {
    expect(matchGrooves(items, { ...base, tags: ["latin", "shuffle"] }).map((x) => x.id)).toEqual(["b"]);
    expect(matchGrooves(items, { ...base, tags: ["latin", "rock"] })).toEqual([]);
    expect(matchGrooves(items, { ...base, focus: ["fills"] }).map((x) => x.id)).toEqual(["c"]);
  });
  it("applies difficulty and BPM / bar ranges, ignoring empty fields", () => {
    expect(matchGrooves(items, { ...base, difficulty: "advanced" }).map((x) => x.id)).toEqual(["c"]);
    expect(matchGrooves(items, { ...base, minBpm: "100", maxBpm: "130" }).map((x) => x.id)).toEqual(["a"]);
    expect(matchGrooves(items, { ...base, minBars: "", maxBars: "0" })).toEqual([]);
    expect(matchGrooves(items, { ...base, minBpm: "  " })).toHaveLength(3);
  });
  it("sorts like the server: new, popular, played", () => {
    expect(matchGrooves(items, base).map((x) => x.id)).toEqual(["b", "a", "c"]);
    expect(matchGrooves(items, { ...base, sort: "popular" }).map((x) => x.id)).toEqual(["c", "a", "b"]);
    expect(matchGrooves(items, { ...base, sort: "played" }).map((x) => x.id)).toEqual(["b", "a", "c"]);
  });
});
