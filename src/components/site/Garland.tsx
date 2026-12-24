import { decorUp, HOLIDAY } from "@/lib/holiday-assets";

const SIZES = {
  /** Across the full page. */
  page: "h-14 sm:h-20 lg:h-24",
  /** Along the top edge of a card or panel. */
  card: "h-10 sm:h-12 [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]",
};

/** A festive pine garland. It repeats across the width at a fixed height, so the whole strand shows on any screen. */
export function Garland({ className = "", size = "page" }: { className?: string; size?: keyof typeof SIZES }) {
  if (!decorUp()) return null;
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none bg-repeat-x bg-center drop-shadow-[0_6px_8px_rgba(31,90,53,0.18)] ${SIZES[size]} ${className}`}
      style={{ backgroundImage: `url(${HOLIDAY.garland})`, backgroundSize: "auto 100%" }}
    />
  );
}

/** A round wreath. */
export function Wreath({ className = "" }: { className?: string }) {
  if (!decorUp()) return null;
  return <img src={HOLIDAY.wreath} alt="" aria-hidden="true" loading="lazy" decoding="async" className={`pointer-events-none select-none ${className}`} />;
}
