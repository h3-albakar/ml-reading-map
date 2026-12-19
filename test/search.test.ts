// Run: node --test test/search.test.ts  (reads the map from disk, no network)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchReads } from "../src/search.ts";
import { noMatch, unknownRoad } from "../src/results.ts";
import type { Data } from "../src/data.ts";

const file = new URL("./map.fixture.json", import.meta.url);
const data = JSON.parse(readFileSync(file, "utf8")) as Data;
type Out = { isError?: boolean; content: { text: string }[] };
const titles = (q: string) => searchReads(data, q).slice(0, 3).map((r) => `${r.role}:${r.title}`);

test("transformers puts a stop read first", () => {
  assert.equal(searchReads(data, "transformers")[0].role, "stop");
});
test("MLOps and LLM inference return hits", () => {
  assert.ok(searchReads(data, "MLOps").length > 0);
  assert.ok(searchReads(data, "LLM inference").length > 0);
});
test("a sentence returns hits", () => {
  assert.ok(searchReads(data, "I want to learn transformers, where do I start?").length > 0);
});
test("ml does not hit MLU-Explain authors", () => {
  assert.ok(searchReads(data, "ml").every((r) => r.road === "ml" || !/MLU/.test(r.author)));
});
test("no match is an error with roads", () => {
  assert.equal(searchReads(data, "zzzzqq").length, 0);
  const out = noMatch(data, "zzzzqq") as Out;
  assert.equal(out.isError, true);
  assert.match(out.content[0].text, /mlops/);
});
test("unknown road lists roads", () => {
  const out = unknownRoad(data, "Deep learning") as Out;
  assert.equal(out.isError, true);
  assert.match(out.content[0].text, /no road/);
});
test("top titles", () => {
  for (const q of ["transformers", "forecasting", "probability", "MLOps", "LLM inference"]) {
    console.log(q, JSON.stringify(titles(q)));
  }
});
