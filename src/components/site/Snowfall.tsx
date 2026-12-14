import { useEffect, useMemo, useState } from "react";

/** Snow starts falling for this long; after it, no new flakes start and the last ones fall off the page. */
export const SNOW_SECONDS = 10;
const FLAKES = 46;

type Flake = { left: number; size: number; delay: number; duration: number; drift: number; spin: number; opacity: number };

function makeFlakes(): Flake[] {
  return Array.from({ length: FLAKES }, (_, i) => {
    const duration = 5 + Math.random() * 4; // 5–9 s to fall
    return {
      left: Math.random() * 100,
      size: 10 + Math.random() * 16,
      // Spread the starts over the first 10 seconds so the last set falls off just after.
      delay: (i / FLAKES) * (SNOW_SECONDS - 1) + Math.random() * 0.8,
      duration,
      drift: (Math.random() - 0.5) * 120,
      spin: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
      opacity: 0.55 + Math.random() * 0.45,
    };
  });
}

/**
 * Falling, rotating snowflakes for the first 10 seconds on the page. Each flake
 * falls once; nothing new starts after 10 s, and the component removes itself
 * when the last flake has left the screen. Off for people who ask for less motion.
 */
export function Snowfall({ tone = "dark" }: { tone?: "dark" | "light" } = {}) {
  const [on, setOn] = useState(false);
  const flakes = useMemo(() => (on ? makeFlakes() : []), [on]);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    const last = (SNOW_SECONDS + 10) * 1000; // latest start + longest fall
    const t = setTimeout(() => setOn(false), last);
    return () => clearTimeout(t);
  }, []);

  if (!on) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className={`snowflake absolute top-0${tone === "light" ? " snowflake-on-light" : ""}`}
          style={{
            left: `${f.left}%`,
            fontSize: `${f.size}px`,
            opacity: f.opacity,
            animationDelay: `${f.delay}s`,
            animationDuration: `${f.duration}s`,
            ["--drift" as string]: `${f.drift}px`,
            ["--spin" as string]: `${f.spin}deg`,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
