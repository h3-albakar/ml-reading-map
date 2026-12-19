// Shapes of what the tools return, and the error messages.
import type { Data, Read } from "./data.ts";

export function asText(value: unknown, isError = false) {
  const result = { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
  return isError ? { ...result, isError: true } : result;
}

export function roadList(data: Data) {
  return data.roads.map((road) => ({ id: road.id, name: road.name }));
}

export function shortRead(read: Read) {
  const { id, title, author, url, why, role, order, road } = read;
  return { id, title, author, url, why, role, order, road };
}

export function noMatch(data: Data, query: string) {
  return asText({
    error: `no reads match "${query}". Try one or two topic words, or pick a road.`,
    roads: roadList(data),
  }, true);
}

export function unknownRoad(data: Data, road: string) {
  return asText({ error: `no road "${road}". Use one of these ids.`, roads: roadList(data) }, true);
}

export function readDetail(data: Data, read: Read) {
  const road = data.roads.find((r) => r.id === read.road);
  const idea = (id: string) => data.ideas.find((i) => i.id === id)?.name ?? id;
  const first = data.items.filter((r) => r.road === read.road && r.role === "stop")
    .sort((a, b) => a.order - b.order)[0];
  return {
    ...shortRead(read),
    kind: read.kind,
    road_name: road?.name,
    road_question: road?.q,
    teaches: read.covers.map(idea),
    read_first: read.needs.map(idea),
    road_starts_with: first && first.id !== read.id
      ? { id: first.id, title: first.title } : "this read is where the road starts",
  };
}
