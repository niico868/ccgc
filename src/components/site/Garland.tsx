/**
 * A festive garland of leaves and twinkling lights that stays on the page.
 * Drawn in SVG so it is sharp on every screen; repeats across the full width.
 */
const BULBS = ["#E9C94C", "#E76F51", "#F4F1E1", "#A7D948", "#D84A2B"];

export function Garland({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  const swags = 6;
  const w = 1200;
  const step = w / swags;
  const path = Array.from({ length: swags }, (_, i) => {
    const x0 = i * step;
    return `${i === 0 ? `M ${x0} 6` : ""} Q ${x0 + step / 2} 58 ${x0 + step} 6`;
  }).join(" ");

  const leaves: { x: number; y: number; r: number }[] = [];
  const bulbs: { x: number; y: number; c: string; d: number }[] = [];
  for (let i = 0; i < swags; i++) {
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const x = i * step + t * step;
      const y = 6 + 2 * (1 - t) * t * 52; // quadratic curve, control point at depth 58
      leaves.push({ x, y, r: (k * 37 + i * 11) % 360 });
      if (k % 2 === 1) bulbs.push({ x, y: y + 9, c: BULBS[(i * 5 + k) % BULBS.length], d: ((i * 7 + k) % 6) * 0.35 });
    }
  }

  return (
    <div aria-hidden="true" className={`pointer-events-none w-full ${className}`} style={flip ? { transform: "scaleY(-1)" } : undefined}>
      <svg viewBox={`0 0 ${w} 80`} preserveAspectRatio="none" className="h-12 w-full sm:h-16">
        <path d={path} fill="none" stroke="#1F5A35" strokeWidth="9" strokeLinecap="round" />
        <path d={path} fill="none" stroke="#2F8C57" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />
        {leaves.map((l, i) => (
          <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.r})`}>
            <ellipse rx="9" ry="4" fill={i % 3 ? "#1F5A35" : "#3E7D4E"} />
            <ellipse rx="7" ry="3" transform="rotate(70)" fill="#2F6B40" />
          </g>
        ))}
        {bulbs.map((b, i) => (
          <g key={i}>
            <rect x={b.x - 2} y={b.y - 6} width="4" height="4" rx="1" fill="#6B4A2B" />
            <ellipse className="garland-bulb" cx={b.x} cy={b.y + 2} rx="4.5" ry="6" fill={b.c} style={{ animationDelay: `${b.d}s` }} />
          </g>
        ))}
      </svg>
    </div>
  );
}
