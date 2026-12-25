import { Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CurvedSection } from "@/components/site/CurvedEdge";
import {
  fmtPoints,
  pointsFor,
  pointsValue,
  POINTS_PER_DRINK_BATCH,
  POINTS_PER_FOOD_BATCH,
} from "@/lib/loyalty";

/** Pieces shared by the Green Points pages. */

export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4";

/** Gold line and diamond, as on the season's greetings graphic. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex items-center gap-4 ${className}`}>
      <i className="h-px w-20 bg-linear-to-r from-transparent to-citrus" />
      <b className="h-3 w-3 rotate-45 bg-citrus" />
      <i className="h-px w-20 bg-linear-to-l from-transparent to-citrus" />
    </div>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h2 className="text-display text-[2.6rem] leading-[1.05] text-leaf-deep lg:text-6xl">
        {children}
      </h2>
      <div aria-hidden className="mt-5 flex items-center gap-4">
        <b className="h-3 w-3 rotate-45 bg-citrus" />
        <i className="h-px w-32 bg-linear-to-r from-citrus to-transparent" />
      </div>
    </div>
  );
}

/**
 * Works out the points for one order, starting from nothing. `yearly` adds how often they order,
 * and shows the total for the year. `children` sit under the calculator.
 */
export function Calculator({
  yearly = false,
  children,
}: {
  yearly?: boolean;
  children?: ReactNode;
}) {
  const [food, setFood] = useState(0);
  const [drink, setDrink] = useState(0);
  const [times, setTimes] = useState(50);
  const points = pointsFor(food, drink);
  const total = yearly ? points * times : points;
  const message =
    food + drink === 0
      ? "Tap + to add what you ordered."
      : points === 0
        ? "You're on your way. Points start at 5 salads or meals, or 6 juices or shots."
        : yearly
          ? `points in a year. That's ${pointsValue(total)} back.`
          : `points for this order. That's ${pointsValue(total)} off when you use them.`;
  return (
    <CurvedSection curve="swags" className="bg-leaf-deep pb-(--edge) text-cream">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 -scale-x-100 bg-[url(/holiday/green-satin.webp)] bg-cover bg-center"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_72%_50%,color-mix(in_oklab,var(--citrus)_26%,transparent),transparent_40%)]"
      />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 lg:grid-cols-2 lg:px-8 lg:py-20">
        <div className="min-w-0">
          <h2 className="text-display text-[2.6rem] leading-[1.05] lg:text-6xl">
            {yearly ? "Try your own year" : "Calculate your salad earnings"}
          </h2>
          {!yearly && (
            <p className="mt-5 max-w-md text-lg leading-relaxed">
              Add up one order at a time. Points are counted in each order, then added together.
            </p>
          )}
          <div className="mt-7 max-w-md space-y-4">
            <Stepper
              label="Salads and meals"
              value={food}
              onChange={setFood}
              set={5}
              earns={POINTS_PER_FOOD_BATCH}
            />
            <Stepper
              label="Juices and shots"
              value={drink}
              onChange={setDrink}
              set={6}
              earns={POINTS_PER_DRINK_BATCH}
            />
            {yearly && <Stepper label="Orders in the year" value={times} onChange={setTimes} />}
          </div>
        </div>
        <div className="min-w-0" aria-live="polite">
          <div className="foil-text -mx-2 -mb-3 -mt-6 lg:-mb-6 text-display text-8xl leading-none lg:text-[11rem]">
            {fmtPoints(total)}
          </div>
          <p className="mt-3 text-lg">{message}</p>
        </div>
        {children}
      </div>
    </CurvedSection>
  );
}

function Stepper({
  label,
  value,
  onChange,
  set,
  earns,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  /** How many make a full set, and the points a set brings. */
  set?: number;
  earns?: number;
}) {
  const left = set ? set - (value % set) : 0;
  const button = `inline-flex h-11 w-11 items-center justify-center rounded-full bg-cream text-leaf-deep hover:bg-citrus active:scale-95 disabled:opacity-40 ${FOCUS} focus-visible:outline-cream`;
  return (
    <div className="flex items-center justify-between gap-4 border-b border-cream/25 pb-4">
      <span className="min-w-0">
        <span className="block text-lg">{label}</span>
        {set && earns && (
          <span className="block text-base text-citrus">
            {value === 0
              ? `${set} brings you ${fmtPoints(earns)} points`
              : `${left} more for ${value < set ? "" : "another "}${fmtPoints(earns)} points`}
          </span>
        )}
      </span>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          className={button}
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= 0}
          onClick={() => onChange(value - 1)}
        >
          <Minus className="h-5 w-5" />
        </button>
        <span className="w-10 text-center text-2xl font-semibold tabular-nums">{value}</span>
        <button
          type="button"
          className={button}
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= 60}
          onClick={() => onChange(value + 1)}
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
