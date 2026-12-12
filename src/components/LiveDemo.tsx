import { useCallback, useEffect, useMemo, useState } from "react";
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
import SignalRadar from "./SignalRadar";
import { StatChip } from "./StatChip";
import CopyButton from "./CopyButton";

const EXAMPLES = ["one.one.one.one", "dns.google", "cloudflare.com", "github.com"];
const MAX_PROBES = 10;

/** Starting selection: Paris, Frankfurt, New York, Tokyo, São Paulo. */
const DEFAULT_PROBES = [1, 13, 44, 49, 52];
/** "World tour": one probe per continent. */
const WORLD_TOUR = [1, 44, 52, 49, 47, 48, 51, 122];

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

function Row({ p }: { p: ResultPoint }) {
  const failed = p.avgMs === null;
  return (
    <li
      title={
        failed
          ? (p.error ?? "No response from this probe.")
          : `Resolved IP: ${p.resolvedIp || "unknown"}`
      }
      className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2.5 transition hover:border-forest/25"
    >
      <span aria-hidden="true" className="w-6 text-center text-base leading-none">
        {p.flag || "🌐"}
      </span>
      <div className="w-40 min-w-0 shrink-0 sm:w-52">
        <p className="truncate text-[13px] font-medium text-white">{p.location}</p>
        {failed ? (
          <p className="truncate font-mono text-[10px] text-rose-300">{p.error ?? "No response"}</p>
        ) : (
          <p className="truncate font-mono text-[10px] text-white/55">
            {p.provider}
            {p.resolvedIp ? <span className="text-white/65"> · {p.resolvedIp}</span> : null}
          </p>
        )}
      </div>
      <div className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
        {!failed && (
          <div
            className={`absolute inset-y-0 left-0 rounded-full ${latencyBarColor(p.avgMs)}`}
            style={{ width: `${latencyBarWidth(p.avgMs)}%` }}
          />
        )}
      </div>
      <span
        className={`w-[86px] shrink-0 rounded-lg border px-2 py-1 text-center font-mono text-[11px] font-semibold ${latencyBadgeClass(p.avgMs)}`}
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
          ? "border-forest/50 bg-forest/15 text-forest-bright"
          : "border-white/15 bg-white/[0.03] text-white/70 hover:border-forest/40 hover:text-forest-bright"
      }`}
    >
      {label}
    </button>
  );
}

export default function LiveDemo() {
  const [target, setTarget] = useState(initialTarget);
  const [state, setState] = useState<TestState>({ status: "idle" });

  // Probe picker — the directory auto-loads on mount (shared, cached request).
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

  const byId = useMemo(
    () => new Map((servers ?? []).map((s) => [s.id, s] as const)),
    [servers],
  );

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
    <section id="demo" className="relative z-10 scroll-mt-24 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <p className="section-label">Live demo</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Try it right now, right here
        </h2>
        <p className="mt-3 max-w-2xl text-white/65">
          Five probes are already picked, one per continent. Change them any time.
        </p>

        <div className="mt-8 fb-panel p-5 sm:p-7">
          {/* Target input row */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <svg
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/55"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
              </svg>
              <label htmlFor="ping-target" className="sr-only">
                Host to ping
              </label>
              <input
                id="ping-target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") runTest();
                }}
                placeholder="domain.com or 1.1.1.1"
                spellCheck={false}
                autoComplete="off"
                className="h-[52px] w-full rounded-xl border border-white/10 bg-black/60 pl-12 pr-4 font-mono text-sm text-white placeholder:text-white/55 outline-none transition focus:border-forest/60 focus:ring-2 focus:ring-forest/20 sm:text-base"
              />
            </div>
            <button
              type="button"
              onClick={runTest}
              disabled={loading || !target.trim() || selected.length === 0}
              title={selected.length === 0 ? "Pick at least one probe first" : undefined}
              className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl bg-forest px-7 font-semibold text-black transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                  Pinging…
                </>
              ) : (
                <>
                  <ZapIcon />
                  Ping it
                </>
              )}
            </button>
          </div>

          {/* Examples + rate limit */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-white/55">Try:</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setTarget(ex)}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-xs text-white/70 transition hover:border-forest/40 hover:text-forest-bright"
              >
                {ex}
              </button>
            ))}
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-white/65">
              <GaugeIcon />
              60 requests / minute, that's the limit
            </span>
          </div>

          {/* Probe picker */}
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerOpen((o) => !o)}
                  aria-expanded={pickerOpen}
                  aria-controls="probe-picker"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 text-sm font-medium text-white transition hover:border-forest/40 hover:text-forest-bright"
                >
                  {pickerOpen ? "Hide the list" : "Pick your probes"}
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                      atLimit
                        ? "bg-amber-400/15 text-amber-300"
                        : "bg-forest/15 text-forest-bright"
                    }`}
                  >
                    {selected.length}/{MAX_PROBES}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(WORLD_TOUR)}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-white/70 transition hover:border-forest/40 hover:text-forest-bright"
                >
                  World tour
                </button>
              </div>
              {selected.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelected([])}
                  className="font-mono text-xs text-white/60 transition hover:text-white"
                >
                  Clear selection
                </button>
              )}
            </div>

            {/* Selected chips */}
            {selected.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selected.map((id) => {
                  const s = byId.get(id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-forest/40 bg-forest/10 py-1 pl-2.5 pr-1.5 text-xs text-forest-bright"
                    >
                      <span aria-hidden="true" className="leading-none">
                        {s ? flagFor(s.country) : "🌐"}
                      </span>
                      {s ? `${s.city}, ${s.country}` : `#${id}`}
                      <button
                        type="button"
                        onClick={() => toggle(id)}
                        aria-label={`Remove ${s?.city ?? id}`}
                        className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-forest-bright/70 transition hover:bg-forest/25 hover:text-forest-bright"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-2.5 w-2.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.5"
                          aria-hidden="true"
                        >
                          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                        </svg>
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Collapsible probe list */}
            {pickerOpen && (
              <div id="probe-picker" className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-black/60">
                <div className="border-b border-white/10 p-3">
                  <label htmlFor="probe-search" className="sr-only">
                    Search probes
                  </label>
                  <input
                    id="probe-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="City, country or provider…"
                    spellCheck={false}
                    className="w-full rounded-lg border border-white/10 bg-black/60 px-3 py-2 font-mono text-xs text-white placeholder:text-white/55 outline-none focus:border-forest/60"
                  />
                </div>

                <div className="max-h-72 overflow-y-auto">
                  {loadingServers && (
                    <div className="space-y-px p-2">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-10 animate-pulse rounded-lg bg-white/[0.03]"
                          style={{ opacity: 1 - i * 0.12 }}
                        />
                      ))}
                    </div>
                  )}

                  {serversError && !loadingServers && (
                    <p className="p-4 font-mono text-xs text-rose-300">{serversError}</p>
                  )}

                  {servers && !loadingServers && (
                    <>
                      {filtered.map((s) => {
                        const isSel = selected.includes(s.id);
                        const disabled = !isSel && atLimit;
                        return (
                          <button
                            type="button"
                            key={s.id}
                            onClick={() => toggle(s.id)}
                            disabled={disabled}
                            title={disabled ? "Ten probes max per test" : undefined}
                            aria-pressed={isSel}
                            className={`flex w-full items-center gap-3 border-b border-white/[0.04] px-4 py-2.5 text-left transition last:border-b-0 ${
                              isSel ? "bg-forest/10" : "hover:bg-white/[0.04]"
                            } ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
                          >
                            <span aria-hidden="true" className="w-6 text-center text-base leading-none">
                              {flagFor(s.country)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm text-white/90">
                                {s.city}, {s.country}
                              </span>
                              <span className="block truncate font-mono text-[10px] text-white/55">
                                {s.provider}
                              </span>
                            </span>
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                isSel
                                  ? "border-forest bg-forest text-black"
                                  : "border-white/25 text-transparent"
                              }`}
                            >
                              <svg
                                viewBox="0 0 24 24"
                                className="h-3 w-3"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3.5"
                                aria-hidden="true"
                              >
                                <path
                                  d="M20 6 9 17l-5-5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                          </button>
                        );
                      })}
                      {filtered.length === 0 && (
                        <p className="p-4 text-center font-mono text-xs text-white/55">
                          Nothing matches “{query}”.
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 font-mono text-[10px] text-white/55">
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
          <div className="mt-6">
            {state.status === "idle" && (
              <div className="rounded-xl border border-dashed border-white/10 bg-black/40 p-8 text-center">
                <SignalRadar />
                <p className="mt-4 font-mono text-sm text-white/65">
                  Five probes are ready. Type a target, hit the button.
                </p>
              </div>
            )}

            {loading && (
              <div className="space-y-2">
                {Array.from({ length: Math.max(selected.length, 3) }).map((_, i) => (
                  <div
                    key={i}
                    className="h-[54px] animate-pulse rounded-xl border border-white/5 bg-white/[0.02]"
                    style={{ animationDelay: `${i * 90}ms`, opacity: 1 - i * 0.12 }}
                  />
                ))}
              </div>
            )}

            {state.status === "error" && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 font-mono text-sm text-rose-300"
              >
                {state.message}
              </div>
            )}

            {state.status === "done" && (
              <div className="fade-up">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-white/65">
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
                  <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    <StatChip label="Global avg" value={formatMs(stats.avg)} tone="text-forest-bright" />
                    <StatChip label="Median" value={formatMs(stats.mid)} tone="text-white" />
                    <StatChip label="Best" value={formatMs(stats.best)} tone="text-white" />
                    <StatChip label="Worst" value={formatMs(stats.worst)} tone="text-amber-300" />
                    <StatChip label="Probes" value={String(stats.probes)} tone="text-white/80" />
                    <StatChip
                      label="Answered"
                      value={`${stats.answered} · ${formatPercent(stats.reach)}`}
                      tone={stats.answered === stats.probes ? "text-forest-bright" : "text-rose-300"}
                    />
                  </div>
                )}

                {visiblePoints.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-black/40 p-5 font-mono text-sm text-white/65">
                    Every probe failed{failedCount > 0 ? ` (${failedCount})` : ""}. Turn off “Hide
                    failures” to see the messages.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {visiblePoints.map((p, i) => (
                      <Row key={`${p.location}-${i}`} p={p} />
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

function ZapIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13 2 4.5 13.5H11l-1 8.5L18.5 10.5H12L13 2z" />
    </svg>
  );
}

function GaugeIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-forest-bright"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
      <path d="m13.4 11.6 3.1-3.1" />
      <path d="M20.3 13a8.5 8.5 0 1 0-16.6 0" />
    </svg>
  );
}
