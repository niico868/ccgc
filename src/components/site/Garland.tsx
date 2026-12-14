import { HOLIDAY } from "@/lib/holiday-assets";

/**
 * A festive pine garland across the full width, made with Higgsfield.
 * flip turns it upside down for the bottom of a page.
 */
export function Garland({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none w-full overflow-hidden ${className}`}>
      <img
        src={HOLIDAY.garland}
        alt=""
        decoding="async"
        className="h-16 w-full object-cover object-center drop-shadow-[0_6px_8px_rgba(31,90,53,0.18)] sm:h-24 lg:h-28"
        style={flip ? { transform: "scaleY(-1)" } : undefined}
      />
    </div>
  );
}

/** A round wreath, made with Higgsfield. */
export function Wreath({ className = "" }: { className?: string }) {
  return <img src={HOLIDAY.wreath} alt="" aria-hidden="true" decoding="async" className={`pointer-events-none select-none ${className}`} />;
}
