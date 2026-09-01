import { pathToFileURL } from "node:url";

import { buildFilters } from "./filter.ts";
import { parseAddress, parseChunk, parseTopics, parseWindow } from "./parse.ts";
import { DEFAULT_CHUNK, MAX_CHUNK } from "./types.ts";
import type { FilterOptions, LogFilter, TopicEntry } from "./types.ts";

const USAGE = [
  "evfilter <from>-<to> [options]",
  "",
  "Build eth_getLogs filter objects from a block window and topic positions.",
  "",
  "Options:",
  "  --topic <hex>    append a topic position (repeatable, order preserved)",
  "  --any <a,b,..>   append one position matching any of the listed topics",
  "  --address <hex>  restrict the filter to a single contract address",
  `  --chunk <n>      blocks per filter, 1..${MAX_CHUNK} (default ${DEFAULT_CHUNK})`,
  "  --json           print one array instead of newline-delimited objects",
  "  --help           print this text and exit",
].join("\n");

function usageError(message: string): number {
  process.stderr.write(`evfilter: ${message}\n`);
  process.stderr.write("run evfilter --help for the option list\n");
  return 2;
}

export function renderLines(filters: readonly LogFilter[]): string {
  return filters.map((filter) => JSON.stringify(filter)).join("\n");
}

export function renderJson(filters: readonly LogFilter[]): string {
  return JSON.stringify(filters, null, 2);
}

export function main(argv: readonly string[]): number {
  const positional: string[] = [];
  const entries: TopicEntry[] = [];
  let address: string | null = null;
  let chunkSize = DEFAULT_CHUNK;
  let asJson = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(`${USAGE}\n`);
      return 0;
    }
    if (arg === "--json") {
      asJson = true;
      continue;
    }
    if (arg === "--topic" || arg === "--any" || arg === "--address" || arg === "--chunk") {
      const value = argv[index + 1];
      if (value === undefined) {
        return usageError(`${arg} requires a value`);
      }
      index += 1;
      if (arg === "--topic") {
        entries.push({ kind: "topic", value });
      } else if (arg === "--any") {
        entries.push({ kind: "any", value });
      } else if (arg === "--address") {
        const parsed = parseAddress(value);
        if (!parsed.ok) {
          return usageError(parsed.issue.message);
        }
        address = parsed.address;
      } else {
        const parsed = parseChunk(value);
        if (!parsed.ok) {
          return usageError(parsed.issue.message);
        }
        chunkSize = parsed.chunkSize;
      }
      continue;
    }
    if (arg.startsWith("--")) {
      return usageError(`unknown option ${arg}`);
    }
    positional.push(arg);
  }

  if (positional.length !== 1) {
    return usageError("expected exactly one block window, for example 18000000-18001000");
  }
  const windowResult = parseWindow(positional[0]);
  if (!windowResult.ok) {
    return usageError(windowResult.issue.message);
  }
  const topicResult = parseTopics(entries);
  if (!topicResult.ok) {
    return usageError(topicResult.issue.message);
  }
  const options: FilterOptions = { topics: topicResult.positions, address, chunkSize };
  const filters = buildFilters(windowResult.window, options);
  const output = asJson ? renderJson(filters) : renderLines(filters);
  process.stdout.write(`${output}\n`);
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
