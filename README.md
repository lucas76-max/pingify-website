# Pingify API

A free API for testing latencies — from a worldwide network of probe servers, with a
single plain `GET` request. No API key, no signup, no POST bodies, no tokens.

![status](https://img.shields.io/badge/API-free-brightgreen) ![auth](https://img.shields.io/badge/auth-none-blue) ![method](https://img.shields.io/badge/method-GET%20only-forest)

## What it does

Pingify runs **real ICMP ping tests** against any IP or domain from probe servers
spread across the globe (research backbones like GÉANT and global carriers like
GCore, SEACOM and Angola Cables), and returns structured JSON with the resolved IP
and average round-trip time.

## Endpoint

```
GET https://lag-test.creatif-france.workers.dev/?server=<id>&url=<host>
```

| Param    | Type             | Description                                          |
| -------- | ---------------- | ---------------------------------------------------- |
| `server` | int, required    | Probe server id — pick one from the directory below  |
| `url`    | string, required | Hostname or IPv4 address to ping                     |
| `action` | `list`           | Returns the full probe server directory as plain text |

### Probe directory

```
GET https://lag-test.creatif-france.workers.dev/?action=list
```

One server per line: `13: Frankfurt, Germany — GÉANT`

### Example

```bash
curl "https://lag-test.creatif-france.workers.dev/?server=13&url=one.one.one.one"
```

```json
{
  "server": { "id": 13, "city": "Frankfurt", "country": "Germany", "provider": "GÉANT" },
  "target_input": "one.one.one.one",
  "resolved_ip": "1.0.0.1",
  "avg_ms": 0.674
}
```

Errors are returned as plain text with a 200 status — check that the body starts
with `{` before parsing:

- `Unknown server: 999` — invalid probe id
- `DNS error: Cannot resolve: xyz` — unresolvable target

### Rate limit

Requests are limited to **60 per minute**. A ping test from 10 probes counts as
10 requests — keep automation polite.

## Site

The frontend (Vite + React + TypeScript + Tailwind) is a developer-focused landing
page with:

- **Live demo** — pick up to 10 probe servers from a searchable flag + city/country list, then ping any target from all of them in parallel with latency bars
- **API docs** — request/response examples and parameter table
- **Network section** — live probe directory with search and network stats

Everything runs client-side: the site is 100% frontend and calls the public
worker API directly from the browser. Design language: pure black, forest-green
accent, starfield hero and terminal mockups — inspired by freebuff.ai.

## Commands

```bash
bun install       # or npm install
bun run dev       # start the dev server
bun run build     # production build to dist/
bun typecheck     # tsc -b --noEmit
```
