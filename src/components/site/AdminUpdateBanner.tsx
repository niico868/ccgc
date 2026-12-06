import { useCallback, useState } from "react";
import { useVisibleRefresh } from "@/hooks/use-visible-refresh";

const ENTRY_RE = /\/assets\/index-[\w-]+\.js/;

function currentEntry(): string | null {
  for (const s of Array.from(document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]'))) {
    const m = s.src.match(ENTRY_RE);
    if (m) return m[0];
  }
  return null;
}

function databaseRef(): string {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "";
  return url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1] ?? "unknown";
}

/**
 * A phone that keeps the admin page open keeps running the old version of the site,
 * which can point at an old database and hide new orders. This checks for a newer
 * published version whenever the page is visible and offers a one-tap reload.
 */
export function AdminUpdateBanner() {
  const [stale, setStale] = useState(false);

  const check = useCallback(async () => {
    const mine = currentEntry();
    if (!mine) return;
    try {
      const res = await fetch(`/?v=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const live = (await res.text()).match(ENTRY_RE)?.[0];
      if (live && live !== mine) setStale(true);
    } catch {
      /* offline: try again next time */
    }
  }, []);

  useVisibleRefresh(check);

  return (
    <>
      {stale && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-coral bg-coral/10 p-4">
          <p className="text-base font-semibold text-leaf-deep">The site was updated. Reload to see every new order.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-leaf-deep px-5 py-3 text-base font-semibold text-white"
          >
            Reload now
          </button>
        </div>
      )}
      <p className="mb-2 text-right text-xs text-brown/70">Database: {databaseRef().slice(0, 6)}</p>
    </>
  );
}
