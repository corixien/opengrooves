import type { Groove } from "./groove";

/** Search, filter and sort settings of the groove overview (values as typed in the form). */
export interface GrooveFilter {
  q: string;
  tags: string[];
  focus: string[];
  difficulty: string;
  minBpm: string;
  maxBpm: string;
  minBars: string;
  maxBars: string;
  sort: "new" | "popular" | "played";
}

const num = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s)) ? null : Number(s));

/**
 * The overview's filters applied to grooves that are already in the browser (offline list).
 * Mirrors the server's /api/grooves query: all selected tags and focus areas must match.
 */
export function matchGrooves(items: Groove[], f: GrooveFilter): Groove[] {
  const q = f.q.trim().toLowerCase();
  const minBpm = num(f.minBpm);
  const maxBpm = num(f.maxBpm);
  const minBars = num(f.minBars);
  const maxBars = num(f.maxBars);
  const out = items.filter((g) => {
    if (q && ![g.title, g.author, g.description].some((s) => s.toLowerCase().includes(q))) return false;
    if (!f.tags.every((t) => g.tags.includes(t as Groove["tags"][number]))) return false;
    if (!f.focus.every((t) => g.focus.includes(t))) return false;
    if (f.difficulty && g.difficulty !== f.difficulty) return false;
    if (minBpm !== null && g.bpm < minBpm) return false;
    if (maxBpm !== null && g.bpm > maxBpm) return false;
    if (minBars !== null && g.bars.length < minBars) return false;
    if (maxBars !== null && g.bars.length > maxBars) return false;
    return true;
  });
  const byNew = (a: Groove, b: Groove) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);
  if (f.sort === "popular") return out.sort((a, b) => b.likes - a.likes || byNew(a, b));
  if (f.sort === "played") return out.sort((a, b) => b.plays - a.plays || byNew(a, b));
  return out.sort(byNew);
}
