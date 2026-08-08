export const TOPIC_PATTERN = /^0x[0-9a-f]{64}$/;
export const ADDRESS_PATTERN = /^0x[0-9a-f]{40}$/;
export const DEFAULT_CHUNK = 500;
export const MAX_CHUNK = 5000;

export type TopicPosition = readonly string[];

export interface BlockWindow {
  readonly from: number;
  readonly to: number;
}

export interface TopicEntry {
  readonly kind: "topic" | "any";
  readonly value: string;
}

export interface FilterOptions {
  readonly topics: readonly TopicPosition[];
  readonly address: string | null;
  readonly chunkSize: number;
}

export interface LogFilter {
  readonly fromBlock: string;
  readonly toBlock: string;
  readonly address?: string;
  readonly topics?: readonly TopicPosition[];
}

export interface ParseIssue {
  readonly field: string;
  readonly message: string;
}

export type WindowResult =
  | { readonly ok: true; readonly window: BlockWindow }
  | { readonly ok: false; readonly issue: ParseIssue };

export type TopicResult =
  | { readonly ok: true; readonly positions: readonly TopicPosition[] }
  | { readonly ok: false; readonly issue: ParseIssue };
