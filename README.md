# evfilter

Turn a block window and an ordered list of topic positions into `eth_getLogs` filter objects. The tool performs no network calls and keeps no state: it reads a range, splits it into chunks, and prints the JSON payloads an indexer or archive node will accept.

## Quick start

```console
$ node --experimental-strip-types src/cli.ts 18000000-18000100 --chunk 50 --topic 0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef
{"fromBlock":"0x112a880","toBlock":"0x112a8b1","topics":[["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"]]}
{"fromBlock":"0x112a8b2","toBlock":"0x112a8e4","topics":[["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"]]}
```

One filter per line, so the output pipes straight into `jq -c` or into a fetcher that reads line by line. Add `--json` to receive a single array instead.

## Options

| Flag | Value | Meaning |
| --- | --- | --- |
| `--topic` | 32-byte hex | Append one topic position; repeatable, order preserved |
| `--any` | comma-separated hex | Append one position matching any listed topic |
| `--address` | 20-byte hex | Restrict the filter to one contract |
| `--chunk` | integer | Maximum blocks per filter (default 500, capped at 5000) |
| `--json` | none | Print one array instead of newline-delimited objects |
| `--help` | none | Print usage and exit with status 0 |

Positions follow EVM slot order: the first `--topic` or `--any` fills slot 0, the second fills slot 1, and so on. A window written as a single number is treated as a one-block range.

## Examples

```console
$ node --experimental-strip-types src/cli.ts 104 --address 0x00000000000000000000000000000000000000ff
{"fromBlock":"0x68","toBlock":"0x68","address":"0x00000000000000000000000000000000000000ff"}
```

Topic alternatives inside one `--any` group are deduplicated after lowercasing, so a repeated value does not widen the filter.

## Output format

Blocks are minimal lowercase hex quantities (`0x112a880`), matching JSON-RPC encoding. `address` and `topics` are omitted entirely when no value was supplied, so the emitted object is the smallest valid filter for the request.

## How it works

1. `parseWindow` validates the bounds and rejects reversed or non-decimal ranges.
2. `parseTopics` normalizes each topic and deduplicates alternatives per position.
3. `chunkWindow` walks the range in fixed steps and never crosses the upper bound.
4. `buildFilter` assembles one object per chunk; `buildFilters` maps the chunks.

## Project layout

```text
package.json
src/types.ts      shared interfaces and limits
src/parse.ts      window, topic, address and chunk parsing
src/filter.ts     chunking and filter construction
src/cli.ts        argument loop and output rendering
tests/filter.test.ts
```

## Development

```console
$ node --experimental-strip-types --test tests/
$ node --experimental-strip-types --check src/cli.ts
```

## Limitations

Filters are printed, not sent: authentication, retries, and rate limiting belong to the caller. Topic values must be full 32-byte hex, and an empty slot is expressed by omitting a position rather than by passing `null`. Licensed under MIT; see `LICENSE`.
