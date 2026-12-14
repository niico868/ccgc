import { HOLIDAY } from "@/lib/holiday-assets";

/**
 * A festive pine garland across the full width, made with Higgsfield.
 * flip turns it upside down for the bottom of a page.
 */
export function Garland({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  // Repeats across the width at a fixed height, so the whole strand shows on any screen size.
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none h-14 w-full bg-repeat-x bg-center drop-shadow-[0_6px_8px_rgba(31,90,53,0.18)] sm:h-20 lg:h-24 ${className}`}
      style={{ backgroundImage: `url(${HOLIDAY.garland})`, backgroundSize: "auto 100%", ...(flip ? { transform: "scaleY(-1)" } : {}) }}
    />
  );
}

/** A round wreath, made with Higgsfield. */
export function Wreath({ className = "" }: { className?: string }) {
  return <img src={HOLIDAY.wreath} alt="" aria-hidden="true" decoding="async" className={`pointer-events-none select-none ${className}`} />;
}
