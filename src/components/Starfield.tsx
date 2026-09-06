import { useMemo } from "react";

/**
 * freebuff.ai-style hero starfield: deterministic twinkling stars plus a few
 * periodic shooting stars. Rendered as absolutely-positioned spans inside a
 * relatively-positioned parent.
 */
export default function Starfield({
  stars = 70,
  shooting = 3,
}: {
  stars?: number;
  shooting?: number;
}) {
  const dots = useMemo(() => {
    // Small deterministic PRNG so the sky is stable between renders.
    let seed = 42;
    const rnd = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const list = Array.from({ length: stars }, () => ({
      left: `${(rnd() * 100).toFixed(2)}%`,
      top: `${(rnd() * 100).toFixed(2)}%`,
      dur: `${(3 + rnd() * 4).toFixed(2)}s`,
      delay: `${(rnd() * 4).toFixed(2)}s`,
      scale: 0.6 + rnd() * 0.9,
    }));
    const shots = Array.from({ length: shooting }, (_, i) => ({
      top: `${(6 + i * 11 + rnd() * 8).toFixed(0)}%`,
      left: `${(rnd() * 40).toFixed(0)}%`,
      delay: `${(i * 2.2 + rnd() * 2).toFixed(1)}s`,
    }));
    return { list, shots };
  }, [stars, shooting]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {dots.list.map((s, i) => (
        <span
          key={i}
          className="lp-star"
          style={{
            left: s.left,
            top: s.top,
            animationDuration: s.dur,
            animationDelay: s.delay,
            transform: `scale(${s.scale})`,
          }}
        />
      ))}
      {dots.shots.map((s, i) => (
        <span
          key={`sh-${i}`}
          className="lp-shooting-star"
          style={{ top: s.top, left: s.left, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}
