import type { ParseIssue, TopicEntry, TopicPosition, TopicResult, WindowResult } from "./types.ts";
import { ADDRESS_PATTERN, MAX_CHUNK, TOPIC_PATTERN } from "./types.ts";

export function parseWindow(raw: string): WindowResult {
  const parts = raw.trim().split("-");
  if (parts.length === 0 || parts.length > 2 || parts.some((part) => !/^\d+$/.test(part))) {
    return fail("window", `expected <from>-<to> or a single block number, got "${raw}"`);
  }
  const bounds = parts.map((part) => Number(part));
  if (bounds.some((value) => !Number.isSafeInteger(value))) {
    return fail("window", "block numbers must be safe integers");
  }
  const from = bounds[0];
  const to = bounds.length === 2 ? bounds[1] : from;
  if (to < from) {
    return fail("window", `upper bound ${to} precedes lower bound ${from}`);
  }
  return { ok: true, window: { from, to } };
}

function fail(field: string, message: string): { ok: false; issue: ParseIssue } {
  return { ok: false, issue: { field, message } };
}

export function normalizeTopic(raw: string): { ok: true; topic: string } | { ok: false; issue: ParseIssue } {
  const topic = raw.trim().toLowerCase();
  if (!TOPIC_PATTERN.test(topic)) {
    return { ok: false, issue: { field: "topic", message: `topic must be 32 bytes of hex, got "${raw}"` } };
  }
  return { ok: true, topic };
}

export function parseTopics(entries: readonly TopicEntry[]): TopicResult {
  const positions: TopicPosition[] = [];
  for (const entry of entries) {
    const alternatives = entry.kind === "any" ? entry.value.split(",") : [entry.value];
    const group: string[] = [];
    for (const alternative of alternatives) {
      const result = normalizeTopic(alternative);
      if (!result.ok) {
        return result;
      }
      if (!group.includes(result.topic)) {
        group.push(result.topic);
      }
    }
    if (group.length === 0) {
      return fail("topic", "topic position has no alternatives");
    }
    positions.push(group);
  }
  return { ok: true, positions };
}

export function parseAddress(raw: string): { ok: true; address: string } | { ok: false; issue: ParseIssue } {
  const address = raw.trim().toLowerCase();
  if (!ADDRESS_PATTERN.test(address)) {
    return { ok: false, issue: { field: "address", message: `address must be 20 bytes of hex, got "${raw}"` } };
  }
  return { ok: true, address };
}

export function parseChunk(raw: string): { ok: true; chunkSize: number } | { ok: false; issue: ParseIssue } {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, issue: { field: "chunk", message: "chunk size must be a positive integer" } };
  }
  const chunkSize = Number(trimmed);
  if (!Number.isSafeInteger(chunkSize) || chunkSize < 1 || chunkSize > MAX_CHUNK) {
    return { ok: false, issue: { field: "chunk", message: `chunk size must be between 1 and ${MAX_CHUNK}` } };
  }
  return { ok: true, chunkSize };
}
