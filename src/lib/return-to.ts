/**
 * Remembers which page to go back to after signing in. Google can send people to the home page
 * instead of the page they started from, so the way back is kept in the tab as well.
 */
const KEY = "ccgc.returnTo";
const MAX_AGE = 10 * 60 * 1000;
const PAGES = ["/loyalty"] as const;
export type ReturnPage = (typeof PAGES)[number];

export function rememberReturnTo(page: ReturnPage) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ page, at: Date.now() }));
  } catch {
    // Storage blocked: they land on the usual page instead.
  }
}

/** The page to go back to, once. Null when there is none or it was set too long ago. */
export function takeReturnTo(): ReturnPage | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return null;
    const { page, at } = JSON.parse(raw) as { page: ReturnPage; at: number };
    return PAGES.includes(page) && Date.now() - at < MAX_AGE ? page : null;
  } catch {
    return null;
  }
}
