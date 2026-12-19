// Search over the cleaned reading list: whole-word matching, basics first.
import type { Data, Read } from "./data.ts";

const FILLER = new Set([
  "i", "want", "to", "learn", "where", "do", "start", "the", "a", "an", "how", "can", "me",
  "about", "and", "of", "in", "on", "for", "is", "my", "get", "into", "understand", "begin",
]);
const ROLE_RANK: Record<string, number> = { stop: 0, side: 1, deep: 2, extra: 3 };

// "Transformers" and "transformer" both become "transformer".
function stem(word: string): string {
  return word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word;
}

function tokens(text: string): Set<string> {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map(stem));
}

export function queryWords(query: string): string[] {
  const all = (query.toLowerCase().match(/[a-z0-9]+/g) ?? []).map(stem);
  const kept = all.filter((word) => !FILLER.has(word));
  return kept.length > 0 ? kept : all;
}

function ideaNames(data: Data, read: Read): string {
  return read.covers.map((id) => data.ideas.find((idea) => idea.id === id)?.name ?? id).join(" ");
}

// Strong text: what the read is called, its road and the ideas it covers.
// Weak text adds author and the why-note, which can mention words in passing.
function fieldTokens(data: Data, read: Read, strong: boolean): Set<string> {
  const road = data.roads.find((r) => r.id === read.road);
  const core = `${read.title} ${road?.name ?? ""} ${read.road} ${ideaNames(data, read)}`;
  return tokens(strong ? core : `${core} ${read.author} ${read.why}`);
}

export function compare(a: Read, b: Read): number {
  const rank = (read: Read) => ROLE_RANK[read.role] ?? 4;
  return rank(a) - rank(b) || a.order - b.order;
}

export function searchReads(data: Data, query: string, road?: string): Read[] {
  const words = queryWords(query);
  const pool = data.items.filter((read) => !road || read.road === road);
  for (const mode of ["all", "any"] as const) {
    for (const strong of [true, false]) {
      const hits = pool.filter((read) => {
        const have = fieldTokens(data, read, strong);
        return mode === "all" ? words.every((w) => have.has(w)) : words.some((w) => have.has(w));
      });
      if (hits.length > 0) return hits.sort(compare);
    }
  }
  return [];
}
