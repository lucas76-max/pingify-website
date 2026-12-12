import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  Code2,
  Gauge,
  Globe2,
  Menu,
  Route,
  ShieldCheck,
  Tag,
  X,
  Zap,
} from "lucide-react";
import CopyButton from "./components/CopyButton";
import LiveDemo from "./components/LiveDemo";
import { API_BASE, flagFor, loadProbeServers, type PingServer } from "./lib/api";

const NAV_LINKS = [
  { href: "#demo", label: "Live demo" },
  { href: "#features", label: "Features" },
  { href: "#api", label: "API" },
  { href: "#network", label: "Network" },
];

export default function App() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape closes the mobile menu.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-paper text-ink">
      <header
        className={`sticky top-0 z-40 transition duration-300 ${
          scrolled ? "border-b border-line bg-paper/85 backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <nav className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="h-7 w-7" />
            <span className="font-display text-[17px] font-semibold tracking-tight">
              pingify<span className="text-forest">.api</span>
            </span>
          </a>

          <div className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-full px-3.5 py-2 text-sm text-ink-soft transition hover:bg-white/5 hover:text-ink"
              >
                {l.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <a href="#demo" className="btn-primary h-10 px-4 text-[13px]">
              Try it free
              <ArrowRight className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close the menu" : "Open the menu"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-soft transition hover:border-forest/40 hover:text-forest md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {menuOpen && (
          <div
            id="mobile-menu"
            className="border-t border-line bg-paper px-5 pb-4 pt-1 md:hidden"
          >
            <div className="flex flex-col">
              {NAV_LINKS.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl py-3 text-sm text-ink-soft transition hover:text-forest"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-64 h-[720px] bg-[radial-gradient(50%_50%_at_50%_35%,rgba(76,167,113,0.16),transparent_70%)]"
        />

        <div className="relative mx-auto max-w-6xl px-5 pb-12 pt-16 sm:px-8 sm:pb-16 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12px] font-medium text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-forest pulse-dot" />
              Community probe network · no API key
            </span>

            <h1 className="mt-7 text-[40px] font-semibold leading-[1.04] sm:text-[64px]">
              Ping any host,
              <br />
              from <span className="text-forest">everywhere</span> on Earth.
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-ink-soft">
              Pingify pings any IP or domain from probe servers around the world. Send one GET
              request, get clean JSON back. No key, nothing to install.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href="#demo" className="btn-primary h-12 px-6 text-[15px]">
                <Zap className="h-4 w-4" />
                Try the live demo
              </a>
              <a href="#api" className="btn-ghost h-12 px-6 text-[15px]">
                Read the docs
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              <span>Free forever</span>
              <span className="h-1 w-1 rounded-full bg-line" />
              <span>One GET request</span>
              <span className="h-1 w-1 rounded-full bg-line" />
              <span>JSON back</span>
            </div>
          </div>
        </div>
      </section>

      <LiveDemo />

      {/* Features */}
      <Section
        id="features"
        label="Why Pingify"
        title="Nothing fancy. It pings, from everywhere."
        intro="No dashboard to learn, no SDK to install. The API does one thing and does it fast."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="card group p-6 transition duration-300 hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-lift"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest/10 text-forest transition group-hover:bg-forest group-hover:text-white">
                {f.icon}
              </div>
              <h3 className="mt-5 text-[17px] font-semibold">{f.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{f.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* API docs */}
      <Section
        id="api"
        label="API reference"
        title="One endpoint. That's it."
        intro="Every request is a plain GET. Give it a hostname or an IPv4 address, read the JSON. That's the whole integration."
      >
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="rounded-md bg-forest/10 px-2 py-0.5 font-mono text-[11px] font-bold text-forest">
                GET
              </span>
              <code className="truncate font-mono text-[13px] text-ink">{API_BASE}/</code>
            </div>
            <span className="hidden font-mono text-[11px] text-ink-muted sm:block">
              application/json
            </span>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                Request
              </p>
              <CodeTabs />
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Response — 200 OK
                </p>
                <CopyButton text={EXAMPLE_RESPONSE} label="Copy JSON" />
              </div>
              <Code>{EXAMPLE_RESPONSE}</Code>
            </div>

            <div className="overflow-x-auto">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                Query parameters
              </p>
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                    <th className="py-2.5 pr-4 font-medium">Param</th>
                    <th className="py-2.5 pr-4 font-medium">Type</th>
                    <th className="py-2.5 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="text-ink-soft">
                  <tr className="border-b border-line/70">
                    <td className="py-3 pr-4 font-mono text-[13px] font-medium text-forest">
                      server
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-ink-muted">
                      int · required
                    </td>
                    <td className="py-3">
                      Probe server id — pick one from{" "}
                      <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-ink">
                        ?action=list
                      </code>
                      .
                    </td>
                  </tr>
                  <tr className="border-b border-line/70">
                    <td className="py-3 pr-4 font-mono text-[13px] font-medium text-forest">url</td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-ink-muted">
                      string · required
                    </td>
                    <td className="py-3">
                      Hostname or IPv4 address to test (e.g.{" "}
                      <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-ink">
                        1.1.1.1
                      </code>
                      ).
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[13px] font-medium text-forest">
                      action
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-ink-muted">
                      string · optional
                    </td>
                    <td className="py-3">
                      <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-forest-bright">
                        list
                      </code>{" "}
                      returns the full probe server directory as plain text.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-line bg-white/[0.03] p-4 text-[13.5px] leading-relaxed text-ink-soft">
              <span className="font-semibold text-ink">Errors —</span> the API answers with plain
              text instead of JSON when something is wrong:{" "}
              <code className="font-mono text-[12px] text-ink">Unknown server: 999</code> for a bad
              probe id, or{" "}
              <code className="font-mono text-[12px] text-ink">
                DNS error: Cannot resolve: xyz
              </code>{" "}
              for an unresolvable target. Check whether the body starts with{" "}
              <code className="font-mono text-[12px] text-ink">{"{"}</code> before parsing.
            </div>

            <div className="flex flex-wrap items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-400/[0.07] p-4 text-[13.5px] leading-relaxed text-ink-soft">
              <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                <span className="font-semibold text-amber-300">Fair use —</span> the API answers up
                to <span className="font-mono text-amber-200">240 requests per minute</span>. A test
                with 10 probes uses 10 of them, so go easy on the automation.
              </span>
            </div>
          </div>
        </div>
      </Section>

      {/* Network */}
      <Section
        id="network"
        label="The network"
        title="A probe almost everywhere"
        intro="Research backbones and global carriers, listed live from the API."
      >
        <NetworkSection />
      </Section>

      {/* CTA */}
      <section className="px-5 pb-20 pt-4 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="relative overflow-hidden rounded-[28px] border border-forest/25 bg-[#10281A] px-6 py-14 text-center text-ink sm:px-12 sm:py-16">
            <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-20" />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(255,255,255,0.22),transparent_70%)]"
            />
            <h2 className="relative text-[30px] font-semibold leading-tight sm:text-[40px]">
              Your first ping is one curl away
            </h2>
            <p className="relative mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-ink-soft">
              No dashboard to configure, no key to rotate, no billing alert at 3am. Just a URL that
              answers with the number you were looking for.
            </p>
            <a
              href="#demo"
              className="btn relative mt-8 h-12 bg-forest px-6 text-[15px] font-semibold text-[#0B100D] transition hover:bg-forest-bright"
            >
              Try it in the demo
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-line px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="h-6 w-6" />
            <span className="text-sm font-semibold">pingify.api</span>
          </div>
          <p className="text-center font-mono text-[11px] text-ink-muted">
            Run on a community probe network · Made for the open internet
          </p>
          <div className="flex gap-6 text-[13px] text-ink-soft">
            <a href="#demo" className="transition hover:text-ink">
              Demo
            </a>
            <a href="#api" className="transition hover:text-ink">
              Docs
            </a>
            <a href="#network" className="transition hover:text-ink">
              Network
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------- Layout ---------- */

function Section({
  id,
  label,
  title,
  intro,
  children,
}: {
  id: string;
  label: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow">{label}</p>
        <h2 className="mt-3 max-w-2xl text-[30px] leading-[1.1] sm:text-[40px]">{title}</h2>
        {intro && (
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">{intro}</p>
        )}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function Code({ children }: { children: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-[#080B09]">
      <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-4 py-2.5">
        <span className="h-2 w-2 rounded-full bg-white/15" />
        <span className="h-2 w-2 rounded-full bg-white/15" />
        <span className="h-2 w-2 rounded-full bg-white/15" />
        <span className="ml-2 font-mono text-[10px] text-white/35">pingify — terminal</span>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-relaxed text-[#C6D2C9]">
        {children}
      </pre>
    </div>
  );
}

/* ---------- Request examples ---------- */

const EXAMPLE_RESPONSE = `{
  "server": { "id": 13, "city": "Frankfurt", "country": "Germany", "provider": "GÉANT" },
  "target_input": "one.one.one.one",
  "resolved_ip": "1.0.0.1",
  "avg_ms": 0.674
}`;

const PING_URL = `${API_BASE}/?server=13&url=one.one.one.one`;

const CODE_SAMPLES: Array<{ id: string; label: string; code: string }> = [
  { id: "curl", label: "curl", code: `curl "${PING_URL}"` },
  {
    id: "js",
    label: "JavaScript",
    code: `const res = await fetch(
  "${PING_URL}",
);
const data = await res.json();
console.log(data.avg_ms); // 0.674`,
  },
  {
    id: "python",
    label: "Python",
    code: `import requests

r = requests.get(
    "${API_BASE}/",
    params={"server": 13, "url": "one.one.one.one"},
    timeout=10,
)
print(r.json()["avg_ms"])  # 0.674`,
  },
  {
    id: "go",
    label: "Go",
    code: `resp, err := http.Get(
  "${PING_URL}",
)
if err != nil {
  log.Fatal(err)
}
defer resp.Body.Close()
// decode resp.Body into a struct`,
  },
];

/** Request examples with a language picker and a copy button. */
function CodeTabs() {
  const [active, setActive] = useState(CODE_SAMPLES[0].id);
  const sample = CODE_SAMPLES.find((s) => s.id === active) ?? CODE_SAMPLES[0];

  return (
    <div>
      <div
        role="tablist"
        aria-label="Request examples"
        className="mb-2 flex flex-wrap items-center gap-1.5"
      >
        {CODE_SAMPLES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={active === s.id}
            onClick={() => setActive(s.id)}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] transition ${
              active === s.id
                ? "border-forest/50 bg-forest/10 text-forest"
                : "border-line bg-white/[0.04] text-ink-muted hover:border-forest/40 hover:text-forest"
            }`}
          >
            {s.label}
          </button>
        ))}
        <span className="ml-auto">
          <CopyButton text={sample.code} label="Copy" />
        </span>
      </div>
      <Code>{sample.code}</Code>
    </div>
  );
}

/* ---------- Network ---------- */

function NetworkSection() {
  const [servers, setServers] = useState<PingServer[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadProbeServers()
      .then((list) => {
        if (!cancelled) setServers(list);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the probe list.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const countries = servers ? new Set(servers.map((s) => s.country)).size : 0;
  const providers = servers ? new Set(servers.map((s) => s.provider)).size : 0;

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { value: servers ? String(servers.length) : "—", label: "probe servers" },
          { value: countries ? String(countries) : "—", label: "countries & territories" },
          { value: providers ? String(providers) : "—", label: "backbone networks" },
        ].map((s) => (
          <div key={s.label} className="card px-6 py-7">
            <p className="font-mono text-[34px] font-semibold leading-none text-ink">{s.value}</p>
            <p className="mt-2.5 text-[13px] text-ink-soft">{s.label}</p>
          </div>
        ))}
      </div>

      {error && (
        <p className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 font-mono text-[12px] text-rose-300">
          {error}
        </p>
      )}

      {servers && <ServerTable servers={servers} />}
    </div>
  );
}

function ServerTable({ servers }: { servers: PingServer[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? servers.filter((s) => `${s.city} ${s.country} ${s.provider}`.toLowerCase().includes(q))
    : servers;

  return (
    <div className="panel mt-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
          Probe directory — {filtered.length} of {servers.length}
        </p>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="City, country or provider…"
          spellCheck={false}
          className="field h-9 w-60 !text-[12px]"
        />
      </div>
      <div className="max-h-[420px] overflow-y-auto">
        <table className="w-full text-left text-sm">
          <tbody>
            {filtered.map((s) => (
              <tr
                key={s.id}
                className="border-b border-line/60 transition last:border-0 hover:bg-white/[0.03]"
              >
                <td className="w-12 py-3 pl-5 pr-3 font-mono text-[11px] text-ink-muted">{s.id}</td>
                <td className="py-3 pr-4 text-[14px]">
                  <span className="mr-2">{flagFor(s.country)}</span>
                  <span className="font-medium text-ink">{s.city}</span>
                  <span className="text-ink-muted">, {s.country}</span>
                </td>
                <td className="py-3 pr-5 text-right font-mono text-[11px] text-ink-muted">
                  {s.provider}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={3} className="px-5 py-10 text-center font-mono text-[12px] text-ink-muted">
                  Nothing matches “{query}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Data ---------- */

const FEATURES: Array<{ title: string; text: string; icon: ReactNode }> = [
  {
    title: "Actually free",
    text: "There's no key to lose and no invoice waiting at the end of the month. Use it for a weekend project or in production. Same deal.",
    icon: <Tag className="h-[18px] w-[18px]" />,
  },
  {
    title: "Plain HTTP GET",
    text: "If you can call fetch, you already know how to use it. One endpoint, two query parameters. That's the whole API.",
    icon: <Code2 className="h-[18px] w-[18px]" />,
  },
  {
    title: "Real ICMP pings",
    text: "Probes send real ICMP echo requests, not TCP handshakes or browser timing tricks. What you measure is what your users feel.",
    icon: <Activity className="h-[18px] w-[18px]" />,
  },
  {
    title: "Probes on real networks",
    text: "The probes run on research backbones like GÉANT and on global carriers, from Paris to Tokyo to São Paulo.",
    icon: <Globe2 className="h-[18px] w-[18px]" />,
  },
  {
    title: "DNS resolution included",
    text: "Every answer includes the IP the probe actually resolved, so you can check geo-routing, CDN steering or anycast behaviour right from the payload.",
    icon: <Route className="h-[18px] w-[18px]" />,
  },
  {
    title: "Plays well with scripts",
    text: "One curl, one JSON object. Drop it into a cron job, a status page, a CI check, or just run it in your terminal.",
    icon: <ShieldCheck className="h-[18px] w-[18px]" />,
  },
];
