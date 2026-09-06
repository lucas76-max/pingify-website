/**
 * Data layer for the Pingify backend:
 * https://lag-test.creatif-france.workers.dev
 *
 * Endpoints (all plain GET, no token, CORS-open):
 * - GET /?action=list          → plain text, one server per line:
 *     "12: Bucharest, Romania — GÉANT"
 * - GET /?server=N&url=host    → JSON ping from one probe server:
 *     { server: { id, city, country, provider }, target_input, resolved_ip, avg_ms }
 *
 * Errors come back as plain text with a 200 status (e.g. "Unknown server: 999",
 * "DNS error: Cannot resolve: xyz"), so we detect them by content shape.
 */

export const API_BASE = "https://lag-test.creatif-france.workers.dev";

export interface PingServer {
  id: number;
  city: string;
  country: string;
  provider: string;
}

export interface PingResult {
  server: PingServer;
  resolvedIp: string;
  avgMs: number | null;
}

export function serverListUrl(): string {
  return `${API_BASE}/?action=list`;
}

export function pingUrl(serverId: number, target: string): string {
  return `${API_BASE}/?server=${serverId}&url=${encodeURIComponent(target)}`;
}

/** Plain-text worker error bodies (the worker answers errors with HTTP 200). */
export function isWorkerErrorBody(text: string): boolean {
  const t = text.trimStart().toLowerCase();
  if (t.startsWith("{")) return false;
  return (
    t.startsWith("unknown server") ||
    t.startsWith("dns error") ||
    t.startsWith("usage:") ||
    t.startsWith("missing") ||
    t.startsWith("invalid") ||
    t.startsWith("error") ||
    t.startsWith("timeout")
  );
}

/** Parse the plain-text server list into structured entries. */
export function parseServerList(text: string): PingServer[] {
  const servers: PingServer[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    // "12: Bucharest, Romania — GÉANT"
    const m = line.match(/^(\d+)[.:]?\s+(.+?)\s+—\s+(.+)$/);
    if (!m) continue;
    const id = Number(m[1]);
    const place = m[2];
    const provider = m[3].trim();
    const sep = place.lastIndexOf(",");
    if (sep === -1) continue;
    servers.push({
      id,
      city: place.slice(0, sep).trim(),
      country: place.slice(sep + 1).trim(),
      provider,
    });
  }
  return servers;
}

/** Fetch + parse the probe-server list (CORS-open direct call). */
export async function fetchServerList(): Promise<PingServer[]> {
  const res = await fetch(serverListUrl(), { headers: { Accept: "text/plain" } });
  if (!res.ok) throw new Error(`Could not load the server list (${res.status}).`);
  const servers = parseServerList(await res.text());
  if (servers.length === 0) throw new Error("The probe network returned no servers.");
  return servers;
}

/** Ping `target` from probe server `id`. Throws Error with a readable message. */
export async function pingFrom(serverId: number, target: string): Promise<PingResult> {
  let res: Response;
  try {
    res = await fetch(pingUrl(serverId, target), {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new Error("Network error — could not reach the probe network.");
  }
  const text = await res.text();
  if (isWorkerErrorBody(text)) {
    const msg = (text.trim().split("\n")[0] ?? "Ping failed.").trim();
    throw new Error(msg.charAt(0).toUpperCase() + msg.slice(1));
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Unexpected response from the probe network.");
  }
  const d = data as {
    server?: { id?: number; city?: string; country?: string; provider?: string };
    resolved_ip?: string;
    avg_ms?: number | string | null;
  };
  if (!d.server || typeof d.server.id !== "number") {
    throw new Error("Unexpected response from the probe network.");
  }
  const avg =
    d.avg_ms === null || d.avg_ms === undefined
      ? null
      : Number.isFinite(Number(d.avg_ms))
        ? Number(d.avg_ms)
        : null;
  return {
    server: {
      id: d.server.id,
      city: d.server.city ?? "",
      country: d.server.country ?? "",
      provider: d.server.provider ?? "",
    },
    resolvedIp: d.resolved_ip ?? "",
    avgMs: avg,
  };
}

/** Run pings from several probe servers in parallel (individual failures captured). */
export async function pingMany(
  serverIds: number[],
  target: string,
): Promise<PromiseSettledResult<PingResult>[]> {
  return Promise.allSettled(serverIds.map((id) => pingFrom(id, target)));
}

export interface ResultPoint {
  flag: string;
  location: string;
  provider: string;
  avgMs: number | null;
  error?: string;
}

export interface PingRun {
  target: string;
  points: ResultPoint[];
}

/** Country → flag emoji (best-effort; falls back to a globe). */
export function flagFor(country: string): string {
  const MAP: Record<string, string> = {
    France: "🇫🇷",
    Russia: "🇷🇺",
    Greece: "🇬🇷",
    Serbia: "🇷🇸",
    Spain: "🇪🇸",
    Slovakia: "🇸🇰",
    Belgium: "🇧🇪",
    Romania: "🇷🇴",
    Hungary: "🇭🇺",
    Ireland: "🇮🇪",
    Germany: "🇩🇪",
    Switzerland: "🇨🇭",
    Lithuania: "🇱🇹",
    Portugal: "🇵🇹",
    Slovenia: "🇸🇮",
    "United Kingdom": "🇬🇧",
    Luxembourg: "🇱🇺",
    Italy: "🇮🇹",
    Poland: "🇵🇱",
    "Czech Republic": "🇨🇿",
    Latvia: "🇱🇻",
    Bulgaria: "🇧🇬",
    Estonia: "🇪🇪",
    Austria: "🇦🇹",
    Croatia: "🇭🇷",
    "United States": "🇺🇸",
    "Saudi Arabia": "🇸🇦",
    Canada: "🇨🇦",
    Singapore: "🇸🇬",
    Australia: "🇦🇺",
    Japan: "🇯🇵",
    "South Africa": "🇿🇦",
    Brazil: "🇧🇷",
    Nigeria: "🇳🇬",
    Ghana: "🇬🇭",
    Angola: "🇦🇴",
    Tanzania: "🇹🇿",
    Uganda: "🇺🇬",
    Kenya: "🇰🇪",
    Mozambique: "🇲🇿",
    Netherlands: "🇳🇱",
    India: "🇮🇳",
    "Hong Kong": "🇭🇰",
    China: "🇨🇳",
    Sweden: "🇸🇪",
    Norway: "🇳🇴",
    Finland: "🇫🇮",
    Denmark: "🇩🇰",
    Ukraine: "🇺🇦",
    Turkey: "🇹🇷",
    Israel: "🇮🇱",
    UAE: "🇦🇪",
    Chile: "🇨🇱",
    Argentina: "🇦🇷",
    Colombia: "🇨🇴",
    Mexico: "🇲🇽",
    Peru: "🇵🇪",
    Armenia: "🇦🇲",
    Azerbaijan: "🇦🇿",
    Kazakhstan: "🇰🇿",
    "Republic of Korea": "🇰🇷",
    "Republic of Moldova": "🇲🇩",
    Uzbekistan: "🇺🇿",
    "United Arab Emirates": "🇦🇪",
  };
  return MAP[country] ?? "🌐";
}
