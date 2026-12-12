export function formatMs(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (value >= 100) return `${value.toFixed(0)} ms`;
  return `${value.toFixed(digits)} ms`;
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${Math.round(value)}%`;
}

/** Green for fast, amber for slow, red for timeouts / failures. */
export function latencyTone(avg: number | null | undefined): "fast" | "ok" | "slow" | "lost" {
  if (avg === null || avg === undefined) return "lost";
  if (avg < 60) return "fast";
  if (avg < 160) return "ok";
  return "slow";
}

export function latencyBadgeClass(avg: number | null | undefined): string {
  switch (latencyTone(avg)) {
    case "fast":
      return "border-forest/40 bg-forest/10 text-forest-bright";
    case "ok":
      return "border-amber-400/40 bg-amber-400/10 text-amber-300";
    case "slow":
      return "border-orange-400/40 bg-orange-400/10 text-orange-300";
    default:
      return "border-rose-500/40 bg-rose-500/10 text-rose-400";
  }
}

/** Middle value of a list of numbers (null when the list is empty). */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/** Width (0–100) of the latency bar for a given ms value. */
export function latencyBarWidth(avg: number | null | undefined): number {
  if (avg === null || avg === undefined || Number.isNaN(avg)) return 0;
  // Log-ish scale: 5ms → 50%, 25ms → 75%, 100ms → 87%, 500ms → 97%
  const pct = 25 + 21 * Math.log10(Math.max(avg, 0.1) / 0.1 + 1) * 2;
  return Math.max(6, Math.min(100, pct));
}

/** Tailwind bar color for a latency value. */
export function latencyBarColor(avg: number | null | undefined): string {
  switch (latencyTone(avg)) {
    case "fast":
      return "bg-forest-bright";
    case "ok":
      return "bg-amber-400";
    case "slow":
      return "bg-orange-400";
    default:
      return "bg-rose-500";
  }
}
