// Loads the public reading list and cleans it before any agent sees it.
// Cleaning matters because the text goes straight into someone's AI assistant:
// only https links, short fields, no hidden control characters.

// The data: any public JSON file works. This one is the reading map's.
const DATA_URL = "https://h3-albakar.github.io/reading-map/map.json";
const MAX_BYTES = 2_000_000;
const KEEP_MS = 5 * 60 * 1000;

export type Road = { id: string; name: string; q: string };
export type Read = {
  id: string; title: string; author: string; url: string; road: string; why: string;
};
export type Data = { roads: Road[]; items: Read[] };

let cached: { data: Data; at: number } | undefined;

function cleanText(value: unknown, max: number): string {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").slice(0, max);
}

function cleanUrl(value: unknown): string {
  const url = String(value ?? "");
  return url.startsWith("https://") ? url.slice(0, 500) : "";
}

function cleanRead(raw: Record<string, unknown>): Read {
  return {
    id: cleanText(raw.id, 80),
    title: cleanText(raw.title, 200),
    author: cleanText(raw.author, 100),
    url: cleanUrl(raw.url),
    road: cleanText(raw.road, 40),
    why: cleanText(raw.why, 400),
  };
}

function cleanRoad(raw: Record<string, unknown>): Road {
  return { id: cleanText(raw.id, 40), name: cleanText(raw.name, 100), q: cleanText(raw.q, 300) };
}

export async function loadData(): Promise<Data> {
  if (cached && Date.now() - cached.at < KEEP_MS) return cached.data;
  const response = await fetch(DATA_URL);
  if (!response.ok) throw new Error(`reading list unavailable (${response.status}), try later`);
  const body = await response.text();
  if (body.length > MAX_BYTES) throw new Error("reading list is too large to load");
  const raw = JSON.parse(body);
  if (!Array.isArray(raw.roads) || !Array.isArray(raw.items)) {
    throw new Error("reading list has an unexpected shape");
  }
  const data = { roads: raw.roads.map(cleanRoad), items: raw.items.map(cleanRead) };
  cached = { data, at: Date.now() };
  return data;
}
