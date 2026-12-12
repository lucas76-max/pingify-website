export function StatChip({
  label,
  value,
  tone = "text-ink",
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-white/[0.03] px-3.5 py-2.5">
      <p className="text-[11px] uppercase tracking-wide text-ink-muted">{label}</p>
      <p className={`mt-0.5 font-mono text-sm font-semibold ${tone}`}>{value}</p>
    </div>
  );
}
