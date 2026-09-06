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
import { formatMs, latencyBadgeClass, latencyBarColor, latencyBarWidth } from "../lib/format";
import SignalRadar from "./SignalRadar";
import { StatChip } from "./StatChip";

const EXAMPLES = ["one.one.one.one", "dns.google", "cloudflare.com", "github.com"];
const MAX_PROBES = 10;

type TestState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; run: PingRun };

function Row({ p }: { p: ResultPoint }) {
  const failed = p.avgMs === null;
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2.5 transition hover:border-forest/25">
      <span className="w-6 text-center text-base leading-none">{p.flag || "🌐"}</span>
      <div className="w-40 min-w-0 shrink-0 sm:w-48">
        <p className="truncate text-[13px] font-medium text-white">{p.location}</p>
        <p className="truncate font-mono text-[10px] text-white/35">{p.provider}</p>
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

export default function LiveDemo() {
  const [target, setTarget] = useState("cloudflare.com");
  const [state, setState] = useState<TestState>({ status: "idle" });

  // Probe picker — the directory auto-loads on mount (shared, cached request).
  const [servers, setServers] = useState<PingServer[] | null>(null);
  const [serversError, setServersError] = useState<string | null>(null);
  const [loadingServers, setLoadingServers] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => {
    let cancelled = false;
    loadProbeServers()
      .then((list) => {
        if (!cancelled) setServers(list);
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

  const byId = useMemo(
    () => new Map((servers ?? []).map((s) => [s.id, s] as const)),
    [servers],
  );

  const filtered = useMemo(() => {
    if (!servers) return [];
    const q = query.trim().toLowerCase();
    if (!q) return servers;
    return servers.filter((s) =>
      `${s.city} ${s.country} ${s.provider}`.toLowerCase().includes(q),
    );
  }, [servers, query]);

  const toggle = useCallback(
    (id: number) => {
      setSelected((cur) => {
        if (cur.includes(id)) return cur.filter((x) => x !== id);
        if (cur.length >= MAX_PROBES) return cur;
        return [...cur, id];
      });
    },
    [],
  );

  const runTest = useCallback(async () => {
    const t = target.trim();
    if (!isValidTarget(t)) {
      setState({ status: "error", message: "That doesn't look like a domain name or an IPv4 address." });
      return;
    }
    if (selected.length === 0) {
      setState({ status: "error", message: "Pick at least one probe first." });
      return;
    }
    setState({ status: "loading" });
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
          avgMs: r.value.avgMs,
          error: r.value.avgMs === null ? "No response" : undefined,
        };
      });
      setState({ status: "done", run: { target: t, points } });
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
      probes: state.run.points.length,
    };
  }, [state]);

  const loading = state.status === "loading";
  const atLimit = selected.length >= MAX_PROBES;

  return (
    <section id="demo" className="relative z-10 scroll-mt-24 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <p className="section-label">Live demo</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Try it right now, right here
        </h2>

        <div className="mt-8 fb-panel p-5 sm:p-7">
          {/* Target input row */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <svg
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/35"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
              </svg>
              <input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") runTest();
                }}
                placeholder="domain.com or 1.1.1.1"
                spellCheck={false}
                autoComplete="off"
                className="h-[52px] w-full rounded-xl border border-white/10 bg-black/60 pl-12 pr-4 font-mono text-sm text-white placeholder:text-white/25 outline-none transition focus:border-forest/60 focus:ring-2 focus:ring-forest/20 sm:text-base"
              />
            </div>
            <button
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
            <span className="font-mono text-xs text-white/35">Try:</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setTarget(ex)}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-xs text-white/50 transition hover:border-forest/40 hover:text-forest-bright"
              >
                {ex}
              </button>
            ))}
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-white/45">
              <GaugeIcon />
              60 requests / minute, that's the limit
            </span>
          </div>

          {/* Probe picker */}
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => setPickerOpen((o) => !o)}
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
              {selected.length > 0 && (
                <button
                  onClick={() => setSelected([])}
                  className="font-mono text-xs text-white/40 transition hover:text-white"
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
                      <span className="leading-none">{s ? flagFor(s.country) : "🌐"}</span>
                      {s ? `${s.city}, ${s.country}` : `#${id}`}
                      <button
                        onClick={() => toggle(id)}
                        aria-label={`Remove ${s?.city ?? id}`}
                        className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-forest-bright/60 transition hover:bg-forest/25 hover:text-forest-bright"
                      >
                        <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3.5">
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
              <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-black/60">
                <div className="border-b border-white/10 p-3">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="City, country or provider…"
                    spellCheck={false}
                    className="w-full rounded-lg border border-white/10 bg-black/60 px-3 py-2 font-mono text-xs text-white placeholder:text-white/25 outline-none focus:border-forest/60"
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
                            key={s.id}
                            onClick={() => toggle(s.id)}
                            disabled={disabled}
                            title={disabled ? "Ten probes max per test" : undefined}
                            className={`flex w-full items-center gap-3 border-b border-white/[0.04] px-4 py-2.5 text-left transition last:border-b-0 ${
                              isSel ? "bg-forest/10" : "hover:bg-white/[0.04]"
                            } ${disabled ? "cursor-not-allowed opacity-35" : ""}`}
                          >
                            <span className="w-6 text-center text-base leading-none">
                              {flagFor(s.country)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm text-white/90">
                                {s.city}, {s.country}
                              </span>
                              <span className="block truncate font-mono text-[10px] text-white/35">
                                {s.provider}
                              </span>
                            </span>
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                isSel
                                  ? "border-forest bg-forest text-black"
                                  : "border-white/20 text-transparent"
                              }`}
                            >
                              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3.5">
                                <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </span>
                          </button>
                        );
                      })}
                      {filtered.length === 0 && (
                        <p className="p-4 text-center font-mono text-xs text-white/35">
                          Nothing matches “{query}”.
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 font-mono text-[10px] text-white/35">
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
                <p className="mt-4 font-mono text-sm text-white/40">
                  Pick your probes, type a target, hit the button.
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
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 font-mono text-sm text-rose-300">
                {state.message}
              </div>
            )}

            {state.status === "done" && (
              <div className="fade-up">
                {stats && (
                  <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <StatChip label="Global avg" value={formatMs(stats.avg)} tone="text-forest-bright" />
                    <StatChip label="Best" value={formatMs(stats.best)} tone="text-white" />
                    <StatChip label="Worst" value={formatMs(stats.worst)} tone="text-amber-300" />
                    <StatChip label="Probes" value={String(stats.probes)} tone="text-white/70" />
                  </div>
                )}

                <ul className="space-y-2">
                  {state.run.points.map((p, i) => (
                    <Row key={`${p.location}-${i}`} p={p} />
                  ))}
                </ul>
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
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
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
    >
      <path d="M12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
      <path d="m13.4 11.6 3.1-3.1" />
      <path d="M20.3 13a8.5 8.5 0 1 0-16.6 0" />
    </svg>
  );
}
