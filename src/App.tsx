import { useEffect, useState, type ReactNode } from "react";
import CopyButton from "./components/CopyButton";
import LiveDemo from "./components/LiveDemo";
import Starfield from "./components/Starfield";
import TerminalWindow from "./components/TerminalWindow";
import { API_BASE, loadProbeServers, flagFor, type PingServer } from "./lib/api";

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
    <div id="top" className="relative min-h-screen overflow-x-clip bg-black font-light text-white">
      {/* Navbar */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          scrolled ? "border-b border-white/[0.06] bg-black/85 backdrop-blur-md" : ""
        }`}
      >
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="h-7 w-7" />
            <span className="text-lg font-semibold tracking-tight">
              pingify<span className="text-forest-bright">.api</span>
            </span>
          </a>
          <div className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-sm text-white/70 transition hover:text-white"
              >
                {l.label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <a
              href="#demo"
              className="rounded-lg border border-forest/40 bg-forest/10 px-4 py-2 text-sm font-medium text-forest-bright transition hover:bg-forest/20"
            >
              Get started
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close the menu" : "Open the menu"}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-white/80 transition hover:border-forest/40 hover:text-forest-bright md:hidden"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </nav>

        {menuOpen && (
          <div
            id="mobile-menu"
            className="border-t border-white/[0.06] bg-black px-4 pb-4 pt-1 md:hidden"
          >
            <div className="flex flex-col">
              {NAV_LINKS.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg py-3 text-sm text-white/80 transition hover:text-forest-bright"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
        <Starfield stars={80} shooting={3} />
        {/* fade to black so later sections sit on pure black, like freebuff.ai */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-black" />

        <div className="relative mx-auto max-w-6xl">
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div>
              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
                Ping any host,
                <br />
                from <span className="text-forest-bright">everywhere</span> on Earth.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/60">
                Pingify pings any IP or domain from probe servers around the world. Send one GET
                request, get JSON back.{" "}
                <span className="text-white">No key, nothing to install.</span>
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#demo"
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-forest px-6 font-semibold text-black transition hover:brightness-110 active:scale-[0.98]"
                >
                  <ZapIcon className="h-4 w-4" />
                  Try the live demo
                </a>
                <a
                  href="#api"
                  className="inline-flex h-12 items-center rounded-xl border border-white/15 px-6 font-medium text-white transition hover:border-forest/50 hover:text-forest-bright"
                >
                  Read the docs
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-white/60">
                <span className="flex items-center gap-1.5">
                  <CheckIcon /> It stays free
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckIcon /> One GET request
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckIcon /> JSON back
                </span>
              </div>
            </div>

            {/* Terminal mockup */}
            <div className="hidden flex-col justify-center gap-3 lg:flex">
              <HeroTerminal />
              <div className="flex justify-end">
                <CopyButton text={TERMINAL_CURL} label="Copy command" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <LiveDemo />

      {/* Features */}
      <Section id="features" label="Why Pingify" title="Nothing fancy. It pings, from everywhere.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="fb-card group p-6 transition duration-300 hover:-translate-y-1 hover:border-forest/30"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-forest/25 bg-forest/10 text-forest-bright">
                {f.icon}
              </div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/55">{f.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* API docs */}
      <Section id="api" label="API reference" title="One endpoint. That's it.">
        <p className="-mt-6 mb-8 max-w-2xl text-white/60">
          Every request is a plain <code className="font-mono text-forest-bright">GET</code>. Give
          it a hostname or an IPv4 address, read the JSON. That's the whole integration.
        </p>
        <div className="fb-panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="rounded-md bg-forest/15 px-2 py-0.5 font-mono text-xs font-bold text-forest-bright">
                GET
              </span>
              <code className="font-mono text-sm">{API_BASE}/</code>
            </div>
            <span className="hidden font-mono text-xs text-white/55 sm:block">application/json</span>
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-white/55">
                Request
              </p>
              <CodeTabs />
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-white/55">
                  Response — 200 OK
                </p>
                <CopyButton text={EXAMPLE_RESPONSE} label="Copy JSON" />
              </div>
              <Pre>{EXAMPLE_RESPONSE}</Pre>
            </div>
            <div className="overflow-x-auto">
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-white/55">
                Query parameters
              </p>
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/55">
                    <th className="py-2 pr-4 font-medium">Param</th>
                    <th className="py-2 pr-4 font-medium">Type</th>
                    <th className="py-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="text-white/70">
                  <tr className="border-b border-white/5">
                    <td className="py-2.5 pr-4 font-mono text-forest-bright">server</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-white/55">int · required</td>
                    <td className="py-2.5">
                      Probe server id — pick one from{" "}
                      <code className="font-mono text-xs text-forest-bright">?action=list</code>.
                    </td>
                  </tr>
                  <tr className="border-b border-white/5">
                    <td className="py-2.5 pr-4 font-mono text-forest-bright">url</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-white/55">string · required</td>
                    <td className="py-2.5">
                      Hostname or IPv4 address to test (e.g.{" "}
                      <code className="font-mono text-xs">1.1.1.1</code>).
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-forest-bright">action</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-white/55">
                      string · optional
                    </td>
                    <td className="py-2.5">
                      <code className="font-mono text-xs text-forest-bright">list</code> returns the
                      full probe server directory as plain text.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm text-white/60">
              <span className="font-semibold text-white">Errors —</span> the API answers with plain
              text instead of JSON when something is wrong:{" "}
              <code className="font-mono text-xs text-white/70">Unknown server: 999</code> for a bad
              probe id, or{" "}
              <code className="font-mono text-xs text-white/70">
                DNS error: Cannot resolve: xyz
              </code>{" "}
              for an unresolvable target. Check whether the body starts with{" "}
              <code className="font-mono text-xs text-white/70">{"{"}</code> before parsing.
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-4 text-sm text-white/60">
              <svg
                className="h-4 w-4 shrink-0 text-amber-300"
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
              <span>
                <span className="font-semibold text-amber-200">Fair use —</span> the API answers up
                to <span className="font-mono text-amber-200">60 requests per minute</span>. A test
                with 10 probes uses 10 of them, so go easy on the automation.
              </span>
            </div>
          </div>
        </div>
      </Section>

      {/* Network */}
      <Section id="network" label="The network" title="A probe almost everywhere">
        <NetworkSection />
      </Section>

      {/* CTA */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="fb-panel relative overflow-hidden p-10 text-center sm:p-14">
            <Starfield stars={40} shooting={1} />
            <div className="absolute inset-x-0 top-0 h-px trace-line" />
            <h2 className="relative text-3xl font-semibold sm:text-4xl">
              Your first ping is one curl away
            </h2>
            <p className="relative mx-auto mt-4 max-w-lg text-white/60">
              No dashboard to configure, no key to rotate, no billing alert at 3am. Just a URL
              that answers with the number you were looking for.
            </p>
            <a
              href="#demo"
              className="relative mt-8 inline-flex h-12 items-center rounded-xl bg-forest px-7 font-semibold text-black transition hover:brightness-110 active:scale-[0.98]"
            >
              Try it in the demo
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-white/[0.06] px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="h-6 w-6" />
            <span className="text-sm font-semibold">pingify.api</span>
          </div>
          <p className="text-center font-mono text-xs text-white/55">
            Run on a community probe network · Made for the open internet
          </p>
          <div className="flex gap-5 text-xs text-white/60">
            <a href="#demo" className="transition hover:text-white">
              Demo
            </a>
            <a href="#api" className="transition hover:text-white">
              Docs
            </a>
            <a href="#network" className="transition hover:text-white">
              Network
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------- Sections ---------- */

function Section({
  id,
  label,
  title,
  children,
}: {
  id: string;
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="relative scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <p className="section-label">{label}</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function Pre({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black/70 p-4 font-mono text-xs leading-relaxed text-white/80">
      {children}
    </pre>
  );
}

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
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              active === s.id
                ? "border-forest/50 bg-forest/15 text-forest-bright"
                : "border-white/10 bg-white/[0.03] text-white/70 hover:border-forest/40 hover:text-forest-bright"
            }`}
          >
            {s.label}
          </button>
        ))}
        <span className="ml-auto">
          <CopyButton text={sample.code} label="Copy" />
        </span>
      </div>
      <Pre>{sample.code}</Pre>
    </div>
  );
}

/* ---------- Hero terminal mockup ---------- */

const TERMINAL_CURL = `curl "${API_BASE}/?server=13&url=one.one.one.one"`;

const TERMINAL_LINES: Array<{ text: string; tone: "cmd" | "out" | "dim" | "ok" }> = [
  { text: `$ ${TERMINAL_CURL}`, tone: "cmd" },
  { text: "{", tone: "out" },
  { text: '  "server": { "id": 13, "city": "Frankfurt", "country": "Germany" },', tone: "out" },
  { text: '  "target_input": "one.one.one.one",', tone: "out" },
  { text: '  "resolved_ip": "1.0.0.1",', tone: "out" },
  { text: '  "avg_ms": 0.674', tone: "ok" },
  { text: "}", tone: "out" },
  { text: "# one plain GET. no key. no signup. no cost.", tone: "dim" },
];

function HeroTerminal() {
  return (
    <TerminalWindow title="pingify — zsh" className="w-full max-w-xl terminal-glow">
      <div className="space-y-1.5 p-5">
        {TERMINAL_LINES.map((l, i) => (
          <p
            key={i}
            className={
              l.tone === "cmd"
                ? "break-all text-white"
                : l.tone === "ok"
                  ? "text-forest-bright"
                  : l.tone === "dim"
                    ? "text-white/55"
                    : "break-all text-white/70"
            }
          >
            {l.text}
          </p>
        ))}
        <p className="text-white">
          <span className="text-forest-bright">›</span>
          <span className="caret-blink ml-1 inline-block h-4 w-2 translate-y-0.5 bg-forest-bright" />
        </p>
      </div>
    </TerminalWindow>
  );
}

/* ---------- Network section ---------- */

function NetworkSection() {
  const [servers, setServers] = useState<PingServer[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Auto-load via the shared cache — one request for the whole page.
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
        <div className="fb-card p-6 text-center">
          <p className="font-mono text-4xl font-bold text-forest-bright">
            {servers ? servers.length : "—"}
          </p>
          <p className="mt-1 text-sm text-white/65">probe servers</p>
        </div>
        <div className="fb-card p-6 text-center">
          <p className="font-mono text-4xl font-bold text-forest-bright">
            {countries || "—"}
          </p>
          <p className="mt-1 text-sm text-white/65">countries &amp; territories</p>
        </div>
        <div className="fb-card p-6 text-center">
          <p className="font-mono text-4xl font-bold">{providers || "—"}</p>
          <p className="mt-1 text-sm text-white/65">backbone networks</p>
        </div>
      </div>

      {error && (
        <p className="mt-8 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 font-mono text-sm text-rose-300">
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
    ? servers.filter((s) =>
        `${s.city} ${s.country} ${s.provider}`.toLowerCase().includes(q),
      )
    : servers;

  return (
    <div className="mt-6 fb-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
        <p className="font-mono text-xs uppercase tracking-wider text-white/55">
          Probe directory — {filtered.length} of {servers.length}
        </p>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="City, country or provider…"
          spellCheck={false}
          className="w-64 rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 font-mono text-xs text-white placeholder:text-white/25 outline-none focus:border-forest/60"
        />
      </div>
      <div className="max-h-[420px] overflow-y-auto">
        <table className="w-full text-left text-sm">
          <thead className="sr-only">
            <tr>
              <th scope="col">Probe id</th>
              <th scope="col">City and country</th>
              <th scope="col">Network</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => (
              <tr key={s.id} className="border-b border-white/5 transition hover:bg-white/[0.03]">
                <td className="py-2.5 pl-5 pr-4 font-mono text-xs text-white/55">{s.id}</td>
                <td className="py-2.5 pr-4">
                  <span className="mr-2">{flagFor(s.country)}</span>
                  <span className="text-white/85">{s.city}</span>
                  <span className="text-white/55">, {s.country}</span>
                </td>
                <td className="py-2.5 pr-5 text-right font-mono text-xs text-white/60">
                  {s.provider}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={3} className="px-5 py-8 text-center font-mono text-sm text-white/55">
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
    icon: <TagIcon />,
  },
  {
    title: "Plain HTTP GET",
    text: "If you can call fetch, you already know how to use it. One endpoint, two query parameters. That's the whole API.",
    icon: <CodeIcon />,
  },
  {
    title: "Real ICMP pings",
    text: "Probes send real ICMP echo requests, not TCP handshakes or browser timing tricks. What you measure is what your users feel.",
    icon: <PulseIcon />,
  },
  {
    title: "Probes on real networks",
    text: "The probes run on research backbones like GÉANT and on global carriers, from Paris to Tokyo to São Paulo.",
    icon: <GlobeIcon />,
  },
  {
    title: "DNS resolution included",
    text: "Every answer includes the IP the probe actually resolved, so you can check geo-routing, CDN steering or anycast behavior right from the payload.",
    icon: <ChartIcon />,
  },
  {
    title: "Plays well with scripts",
    text: "One curl, one JSON object. Drop it into a cron job, a status page, a CI check, or just run it in your terminal.",
    icon: <ShieldIcon />,
  },
];

/* ---------- Icons ---------- */

function CheckIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-forest-bright"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
    >
      <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ZapIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M13 2 4.5 13.5H11l-1 8.5L18.5 10.5H12L13 2z" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"
        strokeLinejoin="round"
      />
      <circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function CodeIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />
    </svg>
  );
}

function PulseIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12h4l3-9 4 18 3-9h6" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M3 3v18h18" />
      <path d="M7 15v3M12 10v8M17 6v12" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3Z" />
      <path d="m9 12 2 2 4-4" strokeLinecap="round" />
    </svg>
  );
}
