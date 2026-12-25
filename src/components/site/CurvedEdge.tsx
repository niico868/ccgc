import type { CSSProperties, ReactNode } from "react";
import { curveClip, GARLAND_SIZES, type CurveName } from "@/lib/garland-curves";
import { decorUp } from "@/lib/holiday-assets";

/** The garland that hangs along a curved edge. Place it inside a `relative` box, whose top is the top of the curve. */
export function EdgeGarland({
  curve,
  flip = false,
  eager = false,
}: {
  curve: CurveName;
  flip?: boolean;
  eager?: boolean;
}) {
  if (!decorUp()) return null;
  const size = (k: keyof typeof GARLAND_SIZES) => {
    const s = GARLAND_SIZES[k];
    return {
      width: s.width,
      height: s.rise + (curve === "nav" ? s.navEdge : s.edge) + s.drop,
    };
  };
  const src = (k: string) => `/holiday/garland/${curve}-${k}.svg`;
  return (
    <picture
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 z-10 block"
      style={{ top: "calc(-1 * var(--garland-rise))" }}
    >
      <source media="(min-width: 640px)" srcSet={src("wide")} {...size("wide")} />
      <img
        src={src("narrow")}
        {...size("narrow")}
        alt=""
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={`h-auto w-full max-w-none select-none ${flip ? "-scale-x-100" : ""}`}
      />
    </picture>
  );
}

/**
 * A page section whose top edge is a curve, with a garland along it.
 * It slides up over the section before it, so that section needs `--edge` of spare room at its
 * foot, and this one starts its content below the curve (see `curve-top` and `curve-foot` in styles.css).
 */
export function CurvedSection({
  curve,
  flip = false,
  garland = true,
  className = "",
  children,
  ...rest
}: {
  curve: CurveName;
  flip?: boolean;
  garland?: boolean;
  className?: string;
  children: ReactNode;
  id?: string;
  "aria-label"?: string;
}) {
  const style: CSSProperties = { clipPath: curveClip(curve, "top", flip) };
  return (
    <section {...rest} className="relative -mt-(--edge) scroll-mt-8">
      <div className={`relative isolate pt-(--edge) ${className}`} style={style}>
        {children}
      </div>
      {garland && <EdgeGarland curve={curve} flip={flip} />}
    </section>
  );
}
