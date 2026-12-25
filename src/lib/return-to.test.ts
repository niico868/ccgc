import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { rememberReturnTo, takeReturnTo } from "./return-to";

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("returns the page once", () => {
  rememberReturnTo("/loyalty");
  expect(takeReturnTo()).toBe("/loyalty");
  expect(takeReturnTo()).toBeNull();
});

it("ignores a page it does not know", () => {
  sessionStorage.setItem(
    "ccgc.returnTo",
    JSON.stringify({ page: "https://evil.example", at: Date.now() }),
  );
  expect(takeReturnTo()).toBeNull();
});

it("forgets after ten minutes", () => {
  vi.useFakeTimers();
  rememberReturnTo("/loyalty");
  vi.advanceTimersByTime(11 * 60 * 1000);
  expect(takeReturnTo()).toBeNull();
});
