import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { FOOD_MIN, DRINK_MIN } from "./menu-data";
import { saladDaysAhead } from "./fulfillment";
import { unavailableMeals } from "./menu-rotation";
import { basketChristmasDate, christmasDayOpen, isChristmasTreat, lunchDate, openChristmasLunches, treatBasketError, treatDays } from "./christmas-lunch";
import { saveCheckoutAttempt } from "./checkout-attempts";
import { deliveryMinimumsMet } from "./order-reliability";

export type BasketCategory = "salad" | "meal" | "juice" | "christmas" | "treat";
export type Fulfillment = "Delivery" | "Pickup";

export type BasketLine = {
  lineId: string;
  itemId: string;
  name: string;
  /** Adjusted unit price customers actually pay (base + seafood addition when applicable). */
  unitPrice: number;
  /** Original product base price, before any seafood addition. */
  basePrice?: number;
  /** Per-unit seafood addition included in unitPrice. */
  seafoodAdd?: number;
  quantity: number;
  category: BasketCategory;
  protein?: string;
  size?: string;
  seafood?: boolean;
  preferences?: string;
  notes?: string;
};

type BasketCtx = {
  attemptKey: string;
  fulfillmentDate: string;
  setFulfillmentDate: (date: string) => void;
  fulfillment: Fulfillment;
  setFulfillment: (value: Fulfillment) => void;
  unavailableLines: BasketLine[];
  /** Set when the basket holds a Christmas lunch: the only date it can be made. */
  christmasDate?: string;
  /** Christmas lunches for different days in one basket. */
  christmasConflict?: string;
  /** True when the basket holds Christmas treats and no lunch: the date list is treat days. */
  treatsOnly: boolean;
  /** Why the treats in the basket can't be ordered as they are. */
  treatError?: string;
  lines: BasketLine[];
  add: (line: Omit<BasketLine, "lineId">) => void;
  remove: (lineId: string) => void;
  setQty: (lineId: string, qty: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  foodCount: number;
  drinkCount: number;
  foodOk: boolean;
  drinkOk: boolean;
  minMet: boolean;
};

const Ctx = createContext<BasketCtx | null>(null);
const KEY = "cgcc.basket.v2";

export function BasketProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<BasketLine[]>([]);
  const [fulfillmentDate, setFulfillmentDate] = useState("");
  const [fulfillment, setFulfillment] = useState<Fulfillment>("Delivery");
  const [ready, setReady] = useState(false);
  const [attemptKey, setAttemptKey] = useState("");

  useEffect(() => {
    let savedAttempt = "";
    try { savedAttempt = localStorage.getItem(`${KEY}.attempt`) ?? ""; } catch {}
    setAttemptKey(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(savedAttempt) ? savedAttempt : crypto.randomUUID());
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
      if (raw) setLines((JSON.parse(raw) as BasketLine[]).map((l) => ({ ...l, protein: l.protein === "Vegan" ? "Vegetarian" : l.protein })));
      const days = saladDaysAhead(6);
      const savedDate = localStorage.getItem(`${KEY}.date`);
      const xmasDays = openChristmasLunches().map((l) => l.date);
      const treatDayValues = treatDays().map((d) => d.value);
      setFulfillmentDate(days.some((d) => d.value === savedDate) || xmasDays.includes(savedDate ?? "") || treatDayValues.includes(savedDate ?? "") ? savedDate ?? "" : days[0]?.value ?? "");
      if (localStorage.getItem(`${KEY}.fulfillment`) === "Pickup") setFulfillment("Pickup");
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); localStorage.setItem(`${KEY}.date`, fulfillmentDate); localStorage.setItem(`${KEY}.fulfillment`, fulfillment); localStorage.setItem(`${KEY}.attempt`, attemptKey); } catch {}
  }, [lines, fulfillmentDate, fulfillment, ready, attemptKey]);

  useEffect(() => {
    if (!ready || !attemptKey || lines.length === 0) return;
    const timer = setTimeout(() => saveCheckoutAttempt(attemptKey, {
      stage: "basket", items: lines, fulfillment, required_fulfillment_date: fulfillmentDate,
      item_count: lines.reduce((s, l) => s + l.quantity, 0),
      subtotal: lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0),
      total: lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0),
    }), 2000);
    return () => clearTimeout(timer);
  }, [lines, fulfillmentDate, fulfillment, ready, attemptKey]);

  const add: BasketCtx["add"] = useCallback((line) => {
    setLines((prev) => [...prev, { ...line, lineId: crypto.randomUUID() }]);
    // A Christmas lunch decides the date, so the customer never picks it twice.
    const date = lunchDate(line);
    if (date) setFulfillmentDate(date);
  }, []);
  // Treats without a lunch: keep the date on a treat day (tomorrow to 23 December).
  useEffect(() => {
    if (!ready || !lines.some(isChristmasTreat) || basketChristmasDate(lines).date) return;
    const days = treatDays();
    if (days.length && !days.some((d) => d.value === fulfillmentDate)) setFulfillmentDate(days[0].value);
  }, [ready, lines, fulfillmentDate]);
  const remove = useCallback((id: string) => setLines((p) => p.filter((l) => l.lineId !== id)), []);
  const setQty = useCallback((id: string, qty: number) =>
    setLines((p) => p.map((l) => (l.lineId === id ? { ...l, quantity: Math.max(1, qty) } : l))), []);
  const clear = useCallback(() => { setLines([]); setAttemptKey(crypto.randomUUID()); }, []);

  const value = useMemo<BasketCtx>(() => {
    // Christmas treats have no delivery minimum, so they don't count as food.
    const foodCount = lines.filter((l) => l.category !== "juice" && !isChristmasTreat(l)).reduce((s, l) => s + l.quantity, 0);
    const drinkCount = lines.filter((l) => l.category === "juice").reduce((s, l) => s + l.quantity, 0);
    // Minimums apply to delivery only; pickup has no minimum.
    const foodOk = fulfillment === "Pickup" || foodCount === 0 || foodCount >= FOOD_MIN;
    const drinkOk = fulfillment === "Pickup" || drinkCount === 0 || drinkCount >= DRINK_MIN;
    const hasItems = lines.length > 0;
    const unavailableLines = unavailableMeals(lines, fulfillmentDate) as BasketLine[];
    const xmas = basketChristmasDate(lines);
    const treatsOnly = lines.some(isChristmasTreat) && !xmas.date;
    const treatError = treatBasketError(lines, fulfillmentDate);
    const dateOk = xmas.date
      ? xmas.date === fulfillmentDate && christmasDayOpen(xmas.date)
      : treatsOnly
        ? treatDays().some((d) => d.value === fulfillmentDate)
        : saladDaysAhead(6).some((d) => d.value === fulfillmentDate);
    return {
      attemptKey, fulfillmentDate, setFulfillmentDate, fulfillment, setFulfillment, unavailableLines,
      christmasDate: xmas.date, christmasConflict: xmas.error, treatsOnly, treatError,
      lines, add, remove, setQty, clear,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      subtotal: lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0),
      foodCount, drinkCount, foodOk, drinkOk,
      minMet: hasItems && deliveryMinimumsMet(fulfillment, foodCount, drinkCount, lines.filter(isChristmasTreat).length) && dateOk && unavailableLines.length === 0 && !xmas.error && !treatError,
    };
  }, [lines, add, remove, setQty, clear, fulfillmentDate, fulfillment, attemptKey]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBasket() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBasket must be used within BasketProvider");
  return ctx;
}
