import test from "node:test";
import assert from "node:assert/strict";

import { buildFilter, buildFilters, chunkWindow, toHex, windowSize } from "../src/filter.ts";
import { parseAddress, parseChunk, parseTopics, parseWindow } from "../src/parse.ts";
import { MAX_CHUNK } from "../src/types.ts";

const TRANSFER = `0x${"dd".repeat(32)}`;
const APPROVAL = `0x${"aa".repeat(32)}`;

function upper(raw: string): string {
  return raw.toUpperCase().replace("0X", "0x");
}

test("parseWindow accepts an inclusive range", () => {
  const result = parseWindow("18000000-18001000");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.window, { from: 18000000, to: 18001000 });
  assert.equal(windowSize(result.window), 1001);
});

test("parseWindow treats a single number as one block", () => {
  const result = parseWindow(" 42 ");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.window, { from: 42, to: 42 });
  assert.equal(windowSize(result.window), 1);
});

test("parseWindow rejects malformed and reversed ranges", () => {
  assert.equal(parseWindow("10-9").ok, false);
  assert.equal(parseWindow("1e3-2e3").ok, false);
  assert.equal(parseWindow("12-").ok, false);
  assert.equal(parseWindow("").ok, false);
});

test("parseTopics keeps order and lowercases values", () => {
  const result = parseTopics([
    { kind: "topic", value: upper(TRANSFER) },
    { kind: "topic", value: APPROVAL },
  ]);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.positions.length, 2);
  assert.deepEqual(result.positions[0], [TRANSFER]);
  assert.deepEqual(result.positions[1], [APPROVAL]);
});

test("parseTopics deduplicates alternatives inside one any group", () => {
  const result = parseTopics([{ kind: "any", value: `${TRANSFER},${upper(TRANSFER)}` }]);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.positions, [[TRANSFER]]);
});

test("parseTopics rejects short topics", () => {
  const result = parseTopics([{ kind: "topic", value: "0xdd" }]);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.issue.field, "topic");
});

test("parseTopics returns no positions for an empty entry list", () => {
  const result = parseTopics([]);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.positions, []);
});

test("parseAddress and parseChunk enforce bounds", () => {
  const address = parseAddress("0x00000000000000000000000000000000000000FF");
  assert.equal(address.ok, true);
  if (address.ok) {
    assert.equal(address.address, "0x00000000000000000000000000000000000000ff");
  }
  assert.equal(parseAddress("0xff").ok, false);
  assert.equal(parseChunk("0").ok, false);
  assert.equal(parseChunk(String(MAX_CHUNK + 1)).ok, false);
  assert.equal(parseChunk("250").ok, true);
});

test("chunkWindow never crosses the upper bound", () => {
  assert.deepEqual(chunkWindow({ from: 1, to: 5 }, 2), [
    { from: 1, to: 2 },
    { from: 3, to: 4 },
    { from: 5, to: 5 },
  ]);
  assert.deepEqual(chunkWindow({ from: 7, to: 9 }, 500), [{ from: 7, to: 9 }]);
  assert.throws(() => chunkWindow({ from: 1, to: 2 }, 0), RangeError);
});

test("chunkWindow keeps a single block window intact", () => {
  assert.deepEqual(chunkWindow({ from: 68, to: 68 }, 500), [{ from: 68, to: 68 }]);
});

test("buildFilters emits one filter per chunk", () => {
  const filters = buildFilters({ from: 100, to: 104 }, { topics: [], address: null, chunkSize: 2 });
  assert.equal(filters.length, 3);
  assert.deepEqual(filters[0], { fromBlock: "0x64", toBlock: "0x65" });
  assert.deepEqual(filters[2], { fromBlock: "0x68", toBlock: "0x68" });
});

test("buildFilter attaches address and topics only when supplied", () => {
  const bare = buildFilter({ from: 1, to: 2 }, { topics: [], address: null, chunkSize: 10 });
  assert.deepEqual(bare, { fromBlock: "0x1", toBlock: "0x2" });
  const full = buildFilter(
    { from: 1, to: 2 },
    { topics: [[TRANSFER]], address: "0x00000000000000000000000000000000000000ff", chunkSize: 10 },
  );
  assert.deepEqual(full.topics, [[TRANSFER]]);
  assert.equal(toHex(255), "0xff");
});

test("toHex rejects negative and unsafe values", () => {
  assert.throws(() => toHex(-1), RangeError);
  assert.throws(() => toHex(Number.MAX_SAFE_INTEGER + 2), RangeError);
});
