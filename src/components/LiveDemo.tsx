import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Gauge, Globe2, Search, X, Zap } from "lucide-react";
import {
  flagFor,
  loadProbeServers,
  isValidTarget,
  pingMany,
  type PingRun,
  type PingServer,
  type ResultPoint,
} from "../lib/api";
import {
  formatMs,
  formatPercent,
  latencyBadgeClass,
  latencyBarColor,
  latencyBarWidth,
  median,
} from "../lib/format";
import { StatChip } from "./StatChip";
import CopyButton from "./CopyButton";

const EXAMPLES = ["one.one.one.one", "dns.google", "cloudflare.com", "github.com"];
const MAX_PROBES = 10;

/** Starting selection: Paris, Frankfurt, New York, Tokyo, São Paulo. */
const DEFAULT_PROBES = [1, 13, 123, 134, 127];
/**
 * "World tour": one probe per continent. We look the probes up by city in the
 * live list, so the chips always show a city and a country, never a bare id.
 */
const WORLD_TOUR_GROUPS = [
  ["Paris", "Frankfurt", "London"], // Europe
  ["Ashburn", "New York"], // North America
  ["Sao Paulo"], // South America
  ["Tokyo", "Singapore", "Mumbai"], // Asia
  ["Sydney"], // Oceania
];

/** City names with the accents removed, so "São Paulo" matches "Sao Paulo". */
function normalizeCity(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** First available probe in each continent group; empty when the list is unknown. */
function worldTourIds(servers: PingServer[] | null): number[] {
  if (!servers) return [];
  const ids: number[] = [];
  for (const cities of WORLD_TOUR_GROUPS) {
    const server = cities
      .map((city) => servers.find((s) => normalizeCity(s.city) === normalizeCity(city)))
      .find((s): s is PingServer => Boolean(s));
    if (server && !ids.includes(server.id)) ids.push(server.id);
    if (ids.length >= MAX_PROBES) break;
  }
  return ids.slice(0, MAX_PROBES);
}

const STORAGE_KEY = "pingify.probes";
const PARAM_TARGET = "target";
const PARAM_PROBES = "servers";

type TestState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; run: PingRun };

function readStoredProbes(): number[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const ids = parsed
      .filter((n): n is number => typeof n === "number" && Number.isInteger(n))
      .slice(0, MAX_PROBES);
    return ids.length > 0 ? ids : null;
  } catch {
    return null;
  }
}

function probesFromParam(raw: string | null): number[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((v) => Number(v.trim()))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, MAX_PROBES);
}

function initialTarget(): string {
  const fromUrl = (new URLSearchParams(window.location.search).get(PARAM_TARGET) ?? "").trim();
  return isValidTarget(fromUrl) ? fromUrl : "cloudflare.com";
}

function initialProbes(): number[] {
  const fromUrl = probesFromParam(new URLSearchParams(window.location.search).get(PARAM_PROBES));
  if (fromUrl.length > 0) return fromUrl;
  return readStoredProbes() ?? DEFAULT_PROBES;
}

/** Keep the address bar in sync, so a test can be shared as a link. */
function syncUrl(target: string, probes: number[]) {
  const params = new URLSearchParams(window.location.search);
  params.set(PARAM_TARGET, target);
  params.set(PARAM_PROBES, probes.join(","));
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}?${params.toString()}${window.location.hash}`,
  );
}

function Row({ p, index }: { p: ResultPoint; index: number }) {
  const failed = p.avgMs === null;
  return (
    <li
      title={
        failed
          ? (p.error ?? "No response from this probe.")
          : `Resolved IP: ${p.resolvedIp || "unknown"}`
      }
      className="flex items-center gap-3 rounded-xl border border-line/80 bg-white/[0.03] px-3.5 py-3 transition hover:border-forest/30"
    >
      <span aria-hidden="true" className="w-5 text-center text-[15px] leading-none">
        {p.flag || "🌐"}
      </span>
      <div className="min-w-0 flex-1 sm:w-[190px] sm:flex-none">
        <p className="truncate text-[13px] font-medium text-ink">{p.location}</p>
        {failed ? (
          <p className="truncate font-mono text-[10px] text-rose-300">{p.error ?? "No response"}</p>
        ) : (
          <p className="truncate font-mono text-[10px] text-ink-muted">
            {p.provider}
            {p.resolvedIp ? <span className="text-ink-soft"> · {p.resolvedIp}</span> : null}
          </p>
        )}
      </div>
      <div className="relative hidden h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.07] sm:block">
        {!failed && (
          <div
            className={`absolute inset-y-0 left-0 rounded-full ${latencyBarColor(p.avgMs)}`}
            style={{
              width: `${latencyBarWidth(p.avgMs)}%`,
              animation: `bar-grow 0.7s cubic-bezier(0.22,1,0.36,1) both`,
              animationDelay: `${index * 70}ms`,
            }}
          />
        )}
      </div>
      <span
        className={`w-[74px] shrink-0 rounded-lg border px-2 py-1 text-center font-mono text-[11px] font-semibold ${latencyBadgeClass(p.avgMs)}`}
      >
        {failed ? (p.error ? "error" : "timeout") : formatMs(p.avgMs)}
      </span>
    </li>
  );
}

function Toggle({
  pressed,
  onClick,
  label,
}: {
  pressed: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`rounded-full border px-3 py-1 font-mono text-[11px] transition ${
        pressed
          ? "border-forest/50 bg-forest/10 text-forest"
          : "border-line bg-white/[0.04] text-ink-muted hover:border-forest/40 hover:text-forest"
      }`}
    >
      {label}
    </button>
  );
}

function EmptyState() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-line bg-white/[0.02] px-6 py-14 text-center">
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(47,125,79,0.10),transparent_70%)]"
      />
      <div className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface2 text-forest">
        <Globe2 className="h-5 w-5" />
      </div>
      <p className="relative mt-4 text-[14px] font-medium text-ink">Ready when you are</p>
      <p className="relative mx-auto mt-1 max-w-xs text-[13px] text-ink-soft">
        Five probes are picked for you. Type a target, then hit Ping. Results show up here in a
        second.
      </p>
    </div>
  );
}

export default function LiveDemo() {
  const [target, setTarget] = useState(initialTarget);
  const [state, setState] = useState<TestState>({ status: "idle" });

  const [servers, setServers] = useState<PingServer[] | null>(null);
  const [serversError, setServersError] = useState<string | null>(null);
  const [loadingServers, setLoadingServers] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number[]>(initialProbes);

  // Results: sorting, failure filter, shareable link.
  const [sortByLatency, setSortByLatency] = useState(false);
  const [hideFailures, setHideFailures] = useState(false);
  const [shareHref, setShareHref] = useState<string | null>(() =>
    window.location.search ? window.location.href : null,
  );

  useEffect(() => {
    let cancelled = false;
    loadProbeServers()
      .then((list) => {
        if (cancelled) return;
        setServers(list);
        // Drop ids the network no longer knows; fall back to a spread of probes.
        const known = new Set(list.map((s) => s.id));
        setSelected((cur) => {
          const kept = cur.filter((id) => known.has(id));
          if (kept.length > 0) return kept;
          const tour = worldTourIds(list);
          if (tour.length > 0) return tour;
          const fallback = DEFAULT_PROBES.filter((id) => known.has(id));
          return fallback.length > 0 ? fallback : list.slice(0, 5).map((s) => s.id);
        });
      })
      .catch((e) => {
        if (!cancelled)
          setServersError(e instanceof Error ? e.message : "Could not load the probe list.");
      })
      .finally(() => {
        if (!cancelled) setLoadingServers(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Remember the probe selection between visits.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
    } catch {
      // Private mode or a full quota: the picker still works for this visit.
    }
  }, [selected]);

  // Escape closes the probe list.
  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen]);

  const byId = useMemo(() => new Map((servers ?? []).map((s) => [s.id, s] as const)), [servers]);

  const worldTour = useMemo(() => worldTourIds(servers), [servers]);

  const filtered = useMemo(() => {
    if (!servers) return [];
    const q = query.trim().toLowerCase();
    if (!q) return servers;
    return servers.filter((s) => `${s.city} ${s.country} ${s.provider}`.toLowerCase().includes(q));
  }, [servers, query]);

  const toggle = useCallback((id: number) => {
    setSelected((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= MAX_PROBES) return cur;
      return [...cur, id];
    });
  }, []);

  const runTest = useCallback(async () => {
    const t = target.trim();
    if (!isValidTarget(t)) {
      setState({
        status: "error",
        message: "That doesn't look like a domain name or an IPv4 address.",
      });
      return;
    }
    if (selected.length === 0) {
      setState({ status: "error", message: "Pick at least one probe first." });
      return;
    }
    setState({ status: "loading" });
    syncUrl(t, selected);
    try {
      const settled = await pingMany(selected, t);
      const points: ResultPoint[] = settled.map((r, i) => {
        const s = byId.get(selected[i]);
        const flag = s ? flagFor(s.country) : "🌐";
        const location = s ? `${s.city}, ${s.country}` : `Server #${selected[i]}`;
        const provider = s?.provider ?? "";
        if (r.status === "rejected") {
          return {
            flag,
            location,
            provider,
            avgMs: null,
            error: r.reason instanceof Error ? r.reason.message : "Ping failed.",
          };
        }
        return {
          flag,
          location,
          provider,
          resolvedIp: r.value.resolvedIp,
          avgMs: r.value.avgMs,
          error: r.value.avgMs === null ? "No response" : undefined,
        };
      });
      setState({ status: "done", run: { target: t, points } });
      setShareHref(window.location.href);
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Something went wrong.",
      });
    }
  }, [target, selected, byId]);

  const stats = useMemo(() => {
    if (state.status !== "done") return null;
    const ok = state.run.points.filter((p) => p.avgMs !== null);
    if (ok.length === 0) return null;
    const avgs = ok.map((p) => p.avgMs!);
    return {
      best: Math.min(...avgs),
      worst: Math.max(...avgs),
      avg: avgs.reduce((a, b) => a + b, 0) / avgs.length,
      mid: median(avgs),
      probes: state.run.points.length,
      answered: ok.length,
      reach: (ok.length / state.run.points.length) * 100,
    };
  }, [state]);

  const visiblePoints = useMemo(() => {
    if (state.status !== "done") return [];
    let points = state.run.points;
    if (hideFailures) points = points.filter((p) => p.avgMs !== null);
    if (sortByLatency) {
      points = [...points].sort((a, b) => (a.avgMs ?? Infinity) - (b.avgMs ?? Infinity));
    }
    return points;
  }, [state, hideFailures, sortByLatency]);

  const loading = state.status === "loading";
  const atLimit = selected.length >= MAX_PROBES;
  const failedCount =
    state.status === "done" ? state.run.points.filter((p) => p.avgMs === null).length : 0;

  return (
    <section id="demo" className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Live demo</p>
            <h2 className="mt-3 text-[30px] leading-[1.1] sm:text-[40px]">
              Try it right now, right here
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-ink-soft">
            Ten probes per test, real ICMP, real numbers. Nothing to sign up for.
          </p>
        </div>

        <div className="panel mt-8 p-4 sm:p-6">
          {/* Target */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Globe2 className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted" />
              <input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") runTest();
                }}
                placeholder="domain.com or 1.1.1.1"
                spellCheck={false}
                autoComplete="off"
                aria-label="Target host"
                className="field h-[52px] pl-12 pr-4 font-mono text-[14px]"
              />
            </div>
            <button
              onClick={runTest}
              disabled={loading || !target.trim() || selected.length === 0}
              title={selected.length === 0 ? "Pick at least one probe first" : undefined}
              className="btn-primary h-[52px] px-6 text-[14px] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Pinging…
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
                  Ping it
                </>
              )}
            </button>
          </div>

          {/* Examples + limit */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
              Try
            </span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setTarget(ex)}
                className="rounded-full border border-line bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-ink-soft transition hover:border-forest/40 hover:text-forest"
              >
                {ex}
              </button>
            ))}
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1 font-mono text-[10.5px] text-ink-muted">
              <Gauge className="h-3.5 w-3.5 text-forest" />
              240 requests / minute, that's the limit
            </span>
          </div>

          {/* Probe picker */}
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setPickerOpen((o) => !o)}
                  aria-expanded={pickerOpen}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-ink transition hover:border-forest/40 hover:text-forest"
                >
                  <Search className="h-3.5 w-3.5" />
                  {pickerOpen ? "Hide the list" : "Pick your probes"}
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold ${
                      atLimit ? "bg-amber-400/15 text-amber-300" : "bg-forest/15 text-forest"
                    }`}
                  >
                    {selected.length}/{MAX_PROBES}
                  </span>
                </button>
                <button
                  onClick={() => setSelected(worldTour)}
                  disabled={worldTour.length === 0}
                  title="One probe per continent: Paris, Ashburn, Sao Paulo, Tokyo, Sydney"
                  className="rounded-full border border-line bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] text-ink-muted transition hover:border-forest/40 hover:text-forest disabled:cursor-not-allowed disabled:opacity-50"
                >
                  World tour
                </button>
              </div>
              {selected.length > 0 && (
                <button
                  onClick={() => setSelected([])}
                  className="font-mono text-[11px] text-ink-muted transition hover:text-ink"
                >
                  Clear selection
                </button>
              )}
            </div>

            {selected.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selected.map((id) => {
                  const s = byId.get(id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-forest/30 bg-forest/10 py-1 pl-2.5 pr-1.5 text-[12px] text-forest"
                    >
                      <span className="leading-none">{s ? flagFor(s.country) : "🌐"}</span>
                      {s ? `${s.city}, ${s.country}` : `#${id}`}
                      <button
                        onClick={() => toggle(id)}
                        aria-label={`Remove ${s?.city ?? id}`}
                        className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-forest/60 transition hover:bg-forest/15 hover:text-forest"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {pickerOpen && (
              <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="border-b border-line p-3">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="City, country or provider…"
                    spellCheck={false}
                    aria-label="Filter probes"
                    className="field h-10 font-mono !text-[12px]"
                  />
                </div>

                <div className="max-h-72 overflow-y-auto">
                  {loadingServers && (
                    <div className="space-y-1 p-2">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-11 animate-pulse rounded-xl bg-white/[0.04]"
                          style={{ opacity: 1 - i * 0.12 }}
                        />
                      ))}
                    </div>
                  )}

                  {serversError && !loadingServers && (
                    <p className="p-4 font-mono text-[12px] text-rose-300">{serversError}</p>
                  )}

                  {servers && !loadingServers && (
                    <>
                      {filtered.map((s) => {
                        const isSel = selected.includes(s.id);
                        const disabled = !isSel && atLimit;
                        return (
                          <button
                            key={s.id}
                            onClick={() => toggle(s.id)}
                            disabled={disabled}
                            title={disabled ? "Ten probes max per test" : undefined}
                            className={`flex w-full items-center gap-3 border-b border-line/60 px-4 py-2.5 text-left transition last:border-b-0 ${
                              isSel ? "bg-forest/10" : "hover:bg-white/[0.04]"
                            } ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
                          >
                            <span className="w-5 text-center text-[15px] leading-none">
                              {flagFor(s.country)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] text-ink">
                                {s.city}, {s.country}
                              </span>
                              <span className="block truncate font-mono text-[10px] text-ink-muted">
                                {s.provider}
                              </span>
                            </span>
                            <span
                              className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border ${
                                isSel ? "border-forest bg-forest text-[#0B100D]" : "border-line"
                              }`}
                            >
                              {isSel && <Check className="h-3 w-3" />}
                            </span>
                          </button>
                        );
                      })}
                      {filtered.length === 0 && (
                        <p className="p-5 text-center font-mono text-[12px] text-ink-muted">
                          Nothing matches “{query}”.
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-line bg-black/20 px-4 py-2 font-mono text-[10px] text-ink-muted">
                  <span>
                    {servers ? `${filtered.length} of ${servers.length} probes` : "Loading…"}
                  </span>
                  <span className={atLimit ? "text-amber-300" : undefined}>
                    ten probes max per test
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Results */}
          <div className="mt-5">
            {state.status === "idle" && <EmptyState />}

            {loading && (
              <div className="space-y-2">
                {Array.from({ length: Math.max(selected.length, 3) }).map((_, i) => (
                  <div
                    key={i}
                    className="h-[54px] animate-pulse rounded-xl border border-line bg-white/[0.03]"
                    style={{ animationDelay: `${i * 90}ms`, opacity: 1 - i * 0.12 }}
                  />
                ))}
              </div>
            )}

            {state.status === "error" && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 font-mono text-[12.5px] text-rose-300"
              >
                {state.message}
              </div>
            )}

            {state.status === "done" && (
              <div className="fade-up">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                    {state.run.target} · showing {visiblePoints.length} of{" "}
                    {state.run.points.length} probes
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Toggle
                      pressed={sortByLatency}
                      onClick={() => setSortByLatency((v) => !v)}
                      label="Fastest first"
                    />
                    <Toggle
                      pressed={hideFailures}
                      onClick={() => setHideFailures((v) => !v)}
                      label="Hide failures"
                    />
                    {shareHref && <CopyButton text={shareHref} label="Copy link" />}
                  </div>
                </div>

                {stats && (
                  <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    <StatChip label="Global avg" value={formatMs(stats.avg)} tone="text-forest" />
                    <StatChip label="Median" value={formatMs(stats.mid)} />
                    <StatChip label="Best" value={formatMs(stats.best)} />
                    <StatChip label="Worst" value={formatMs(stats.worst)} tone="text-amber-300" />
                    <StatChip label="Probes" value={String(stats.probes)} tone="text-ink-soft" />
                    <StatChip
                      label="Answered"
                      value={`${stats.answered} · ${formatPercent(stats.reach)}`}
                      tone={
                        stats.answered === stats.probes ? "text-forest" : "text-rose-300"
                      }
                    />
                  </div>
                )}

                {visiblePoints.length === 0 ? (
                  <p className="rounded-2xl border border-line bg-white/[0.03] p-5 font-mono text-[12.5px] text-ink-soft">
                    Every probe failed{failedCount > 0 ? ` (${failedCount})` : ""}. Turn off “Hide
                    failures” to see the messages.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {visiblePoints.map((p, i) => (
                      <Row key={`${p.location}-${i}`} p={p} index={i} />
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
