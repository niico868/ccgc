import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Hearts on menu items. Each browser gets a random id kept in localStorage, so
 * customers can favorite without signing in and one browser counts once per item.
 * Counts come from the database; if it is unreachable the heart still works locally.
 */
const DEVICE_KEY = "ccgc:device-id";
const LIKED_KEY = "ccgc:favorites";

type State = { liked: Set<string>; counts: Map<string, number>; loaded: boolean };
let state: State = { liked: new Set(), counts: new Map(), loaded: false };
const listeners = new Set<() => void>();
let started = false;

function emit() { listeners.forEach((l) => l()); }
function setState(next: Partial<State>) { state = { ...state, ...next }; emit(); }

function storage(): Storage | undefined {
  try { return typeof window === "undefined" ? undefined : window.localStorage; } catch { return undefined; }
}

function deviceId(): string {
  const s = storage();
  let id = s?.getItem(DEVICE_KEY) ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    id = crypto.randomUUID();
    try { s?.setItem(DEVICE_KEY, id); } catch { /* private mode */ }
  }
  return id;
}

function saveLiked(liked: Set<string>) {
  try { storage()?.setItem(LIKED_KEY, JSON.stringify([...liked])); } catch { /* private mode */ }
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    const raw = storage()?.getItem(LIKED_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    if (Array.isArray(arr)) setState({ liked: new Set(arr.filter((x): x is string => typeof x === "string")) });
  } catch { /* ignore bad data */ }
  void Promise.resolve(supabase.rpc("favorite_counts")).then(({ data, error }) => {
    if (error || !data) return;
    setState({ counts: new Map(data.map((r) => [r.item_id, Number(r.favorites)])), loaded: true });
  }).catch(() => {});
}

function subscribe(l: () => void) { start(); listeners.add(l); return () => { listeners.delete(l); }; }
const serverSnapshot: State = { liked: new Set(), counts: new Map(), loaded: false };

export function useFavorite(itemId: string) {
  const s = useSyncExternalStore(subscribe, () => state, () => serverSnapshot);
  const liked = s.liked.has(itemId);
  const count = s.counts.get(itemId) ?? 0;
  return { liked, count, showCount: s.loaded, toggle: () => toggleFavorite(itemId) };
}

export function toggleFavorite(itemId: string) {
  const on = !state.liked.has(itemId);
  const liked = new Set(state.liked);
  if (on) liked.add(itemId); else liked.delete(itemId);
  const counts = new Map(state.counts);
  counts.set(itemId, Math.max(0, (counts.get(itemId) ?? 0) + (on ? 1 : -1)));
  saveLiked(liked);
  setState({ liked, counts });
  void Promise.resolve(supabase.rpc("set_favorite", { _item_id: itemId, _device_id: deviceId(), _on: on }))
    .then(({ data, error }) => {
      if (error || typeof data !== "number") return;
      const c = new Map(state.counts); c.set(itemId, Number(data)); setState({ counts: c });
    })
    .catch(() => {});
}
