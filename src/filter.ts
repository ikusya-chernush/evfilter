import type { BlockWindow, FilterOptions, LogFilter } from "./types.ts";

export function windowSize(window: BlockWindow): number {
  return window.to - window.from + 1;
}

export function toHex(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`block number must be a non-negative safe integer, got ${value}`);
  }
  return `0x${value.toString(16)}`;
}

export function chunkWindow(window: BlockWindow, chunkSize: number): BlockWindow[] {
  if (!Number.isSafeInteger(chunkSize) || chunkSize < 1) {
    throw new RangeError(`chunk size must be a positive integer, got ${chunkSize}`);
  }
  const chunks: BlockWindow[] = [];
  let from = window.from;
  while (from <= window.to) {
    const to = Math.min(from + chunkSize - 1, window.to);
    chunks.push({ from, to });
    from = to + 1;
  }
  return chunks;
}

export function buildFilter(window: BlockWindow, options: FilterOptions): LogFilter {
  const topics = options.topics.length > 0 ? options.topics : null;
  return {
    fromBlock: toHex(window.from),
    toBlock: toHex(window.to),
    ...(options.address === null ? {} : { address: options.address }),
    ...(topics === null ? {} : { topics }),
  };
}

export function buildFilters(window: BlockWindow, options: FilterOptions): LogFilter[] {
  return chunkWindow(window, options.chunkSize).map((chunk) => buildFilter(chunk, options));
}
