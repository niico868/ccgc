/**
 * Pine garland with warm gold lights, red bows and baubles that stays on the page.
 * Drawn in SVG (sharp on every screen) with a fixed pseudo-random pattern so the
 * server and browser draw the same thing.
 */
const W = 1200;
const SWAGS = 4;
const STEP = W / SWAGS;
const DEPTH = 46;

function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/** Point on swag i at t (0..1): a shallow curve hanging between two hooks. */
function point(i: number, t: number) {
  return { x: i * STEP + t * STEP, y: 14 + Math.sin(Math.PI * t) * DEPTH };
}

const NEEDLES: { x1: number; y1: number; x2: number; y2: number; c: string; w: number }[] = [];
const LIGHTS: { x: number; y: number; d: number }[] = [];
const BAUBLES: { x: number; y: number; r: number }[] = [];
for (let i = 0; i < SWAGS; i++) {
  for (let k = 0; k <= 120; k++) {
    const t = k / 120;
    const p = point(i, t);
    for (let n = 0; n < 3; n++) {
      const s = i * 1000 + k * 7 + n;
      const a = rand(s) * Math.PI * 2;
      const len = 7 + rand(s + 1) * 9;
      const jx = (rand(s + 2) - 0.5) * 10;
      const jy = (rand(s + 3) - 0.5) * 10;
      NEEDLES.push({
        x1: p.x + jx,
        y1: p.y + jy,
        x2: p.x + jx + Math.cos(a) * len,
        y2: p.y + jy + Math.sin(a) * len,
        c: ["#1E4D2B", "#2E6B3A", "#3F7F45", "#264F30"][Math.floor(rand(s + 4) * 4)],
        w: 1.6 + rand(s + 5) * 1.2,
      });
    }
    if (k % 12 === 6) LIGHTS.push({ x: p.x + (rand(k + i) - 0.5) * 8, y: p.y + (rand(k * 3 + i) - 0.5) * 10, d: rand(k + i * 5) * 2.4 });
  }
  const mid = point(i, 0.5);
  if (i % 2 === 1) BAUBLES.push({ x: mid.x, y: mid.y + 26, r: 11 });
}

function Bow({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 C -26 -22 -40 6 -6 6 Z" fill="#C4161C" />
      <path d="M0 0 C 26 -22 40 6 6 6 Z" fill="#C4161C" />
      <path d="M-3 4 L -16 34 L -8 30 L -4 38 L 1 6 Z" fill="#A50F14" />
      <path d="M3 4 L 16 34 L 8 30 L 4 38 L -1 6 Z" fill="#A50F14" />
      <circle r="6" fill="#E0242B" />
      <path d="M-20 -6 C -16 -12 -10 -10 -6 -4" stroke="#F26B6F" strokeWidth="2" fill="none" />
    </g>
  );
}

export function Garland({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative z-10 w-full ${className}`} style={flip ? { transform: "scaleY(-1)" } : undefined}>
      <svg viewBox={`0 0 ${W} 110`} preserveAspectRatio="none" className="h-16 w-full sm:h-24">
        <defs>
          <radialGradient id="garland-glow">
            <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFC94A" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="garland-bauble" cx="35%" cy="30%">
            <stop offset="0%" stopColor="#FF8A8A" />
            <stop offset="45%" stopColor="#D01E26" />
            <stop offset="100%" stopColor="#7E0A0F" />
          </radialGradient>
        </defs>
        {NEEDLES.map((n, i) => (
          <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke={n.c} strokeWidth={n.w} strokeLinecap="round" />
        ))}
        {BAUBLES.map((b, i) => (
          <g key={i}>
            <line x1={b.x} y1={b.y - 26} x2={b.x} y2={b.y - b.r} stroke="#B8902F" strokeWidth="1.5" />
            <rect x={b.x - 4} y={b.y - b.r - 4} width="8" height="5" rx="1" fill="#C9A23A" />
            <circle cx={b.x} cy={b.y} r={b.r} fill="url(#garland-bauble)" />
          </g>
        ))}
        {LIGHTS.map((l, i) => (
          <g key={i} className="garland-bulb" style={{ animationDelay: `${l.d}s` }}>
            <circle cx={l.x} cy={l.y} r="9" fill="url(#garland-glow)" />
            <circle cx={l.x} cy={l.y} r="2.6" fill="#FFF3C4" />
          </g>
        ))}
        {Array.from({ length: SWAGS + 1 }, (_, i) => (
          <Bow key={i} x={i * STEP} y={16} s={i === 0 || i === SWAGS ? 0.9 : 0.75} />
        ))}
      </svg>
    </div>
  );
}
