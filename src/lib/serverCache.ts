import { fetchServerList, type PingServer } from "./api";

let cache: Promise<PingServer[]> | null = null;

/**
 * Load the probe directory once per page load. Concurrent callers (demo picker,
 * network section) share a single in-flight request — important because the API
 * is rate-limited to 240 requests per minute.
 */
export function loadProbeServers(): Promise<PingServer[]> {
  if (!cache) {
    cache = fetchServerList().catch((e) => {
      cache = null; // allow a retry after a failure
      throw e;
    });
  }
  return cache;
}
