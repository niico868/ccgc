import { decorUp } from "@/lib/holiday-assets";

/**
 * A string of coloured Christmas lights that hangs from the top edge of a card or photo.
 * Drawn in CSS (.light-string in styles.css) as one repeating strip, so it fits any width
 * and stays light even with many cards on a page. Never blocks taps.
 */
export function LightString({ className = "" }: { className?: string }) {
  if (!decorUp()) return null;
  return <div aria-hidden="true" className={`light-string pointer-events-none ${className}`} />;
}

const BALLS = [
  { drop: 34, size: 30, color: "red" },
  { drop: 62, size: 38, color: "gold" },
  { drop: 22, size: 26, color: "green" },
] as const;

/** Three glass Christmas balls hanging on ribbons from the edge above them. */
export function Baubles({ className = "" }: { className?: string }) {
  if (!decorUp()) return null;
  return (
    <div aria-hidden="true" className={`pointer-events-none flex items-start gap-2 ${className}`}>
      {BALLS.map((b, i) => (
        <span key={b.color} className="bauble" style={{ animationDelay: `${i * -1.3}s` }}>
          <span className="bauble-ribbon" style={{ height: b.drop }} />
          <span className="bauble-cap" />
          <span className={`bauble-ball bauble-${b.color}`} style={{ width: b.size, height: b.size }} />
        </span>
      ))}
    </div>
  );
}
