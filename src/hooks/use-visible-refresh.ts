import { useEffect } from "react";

/** Refresh on entry, every visible minute (or `every` milliseconds), and immediately on returning to the tab. */
export function useVisibleRefresh(refresh: () => void | Promise<void>, enabled = true, every = 60_000): void {
  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const visibleRefresh = () => { if (document.visibilityState === "visible") void refresh(); };
    const interval = setInterval(visibleRefresh, every);
    document.addEventListener("visibilitychange", visibleRefresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", visibleRefresh);
    };
  }, [refresh, enabled, every]);
}