import { useEffect } from "react";

/** Refresh on entry, every visible minute, and immediately on returning to the tab. */
export function useVisibleRefresh(refresh: () => void | Promise<void>, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const visibleRefresh = () => { if (document.visibilityState === "visible") void refresh(); };
    const interval = setInterval(visibleRefresh, 60_000);
    document.addEventListener("visibilitychange", visibleRefresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", visibleRefresh);
    };
  }, [refresh, enabled]);
}