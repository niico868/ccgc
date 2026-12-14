import { useEffect, useState } from "react";

/**
 * True while the visitor is scrolling down the page, so a top bar can slide away
 * and give the content more room. Any scroll back up (or reaching the top) shows it again.
 * Pass `pinned` to keep the bar showing, for example while its menu is open.
 */
export function useHideOnScroll(pinned = false, { offset = 96, step = 6 } = {}): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (pinned) {
      setHidden(false);
      return;
    }
    let last = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.max(0, window.scrollY);
      const delta = y - last;
      if (y < offset) setHidden(false);
      else if (delta > step) setHidden(true);
      else if (delta < -step) setHidden(false);
      if (Math.abs(delta) > step || y < offset) last = y;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pinned, offset, step]);

  return hidden;
}

/** Classes that slide a sticky top bar up and fade it out while hidden. */
export const hideOnScrollClass = (hidden: boolean) =>
  `transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
    hidden ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
  }`;
