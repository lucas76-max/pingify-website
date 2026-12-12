export type { PingResult, PingRun, PingServer, ResultPoint } from "./lagtest";
export {
  API_BASE,
  fetchServerList,
  flagFor,
  isRateLimitBody,
  parseServerList,
  pingFrom,
  pingMany,
  pingUrl,
  serverListUrl,
} from "./lagtest";
export { loadProbeServers } from "./serverCache";

/** Validate a hostname or IPv4 target before spending probe requests. */
export function isValidTarget(value: string): boolean {
  const v = value.trim();
  if (v.length < 3 || v.length > 253) return false;
  const ipv4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  if (ipv4.test(v)) return true;
  const hostname = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;
  return hostname.test(v);
}
