export default function SignalRadar({ locationCount }: { locationCount?: number }) {
  const blips: Array<{ cx: string; cy: string; size: number; delay: string }> = [
    { cx: "31%", cy: "28%", size: 5, delay: "0s" },
    { cx: "68%", cy: "18%", size: 4, delay: "0.6s" },
    { cx: "79%", cy: "56%", size: 5, delay: "1.1s" },
    { cx: "58%", cy: "74%", size: 4, delay: "0.3s" },
    { cx: "22%", cy: "60%", size: 4.5, delay: "0.9s" },
    { cx: "45%", cy: "45%", size: 3.5, delay: "1.4s" },
    { cx: "12%", cy: "40%", size: 3.5, delay: "1.8s" },
    { cx: "86%", cy: "34%", size: 4, delay: "2.1s" },
  ];

  return (
    <div className="relative mx-auto aspect-square w-full max-w-md">
      <div className="absolute inset-0 rounded-full border border-forest/10" />
      <div className="absolute inset-[12%] rounded-full border border-forest/15" />
      <div className="absolute inset-[24%] rounded-full border border-forest/20" />
      <div className="absolute inset-[36%] rounded-full border border-forest/30" />
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#54a967" stopOpacity="0" />
            <stop offset="100%" stopColor="#54a967" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        <g className="radar-sweep">
          <path d="M50 50 L50 4 A46 46 0 0 1 82.5 17.5 Z" fill="url(#sweep)" />
          <line x1="50" y1="50" x2="50" y2="4" stroke="#54a967" strokeWidth="0.5" />
        </g>
        {blips.map((b, i) => (
          <circle
            key={i}
            cx={b.cx}
            cy={b.cy}
            r={b.size / 2}
            fill="#7fd392"
            className="blip"
            style={{ animationDelay: b.delay }}
          />
        ))}
      </svg>
      <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-forest-bright shadow-[0_0_24px_6px_rgba(84,169,103,0.55)]" />
      {locationCount !== undefined && (
        <div className="absolute inset-x-0 bottom-[6%] text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/55">
            {locationCount} locations
          </p>
        </div>
      )}
    </div>
  );
}
