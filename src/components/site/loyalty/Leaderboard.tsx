import { num } from "@/lib/loyalty";

// Second, first, third, so the winner stands in the middle like a podium.
const PODIUM = [
  {
    place: 2,
    label: "Second",
    name: "Shivani M.",
    points: 680,
    step: "h-[calc(7rem+var(--edge))] lg:h-[calc(10rem+var(--edge))]",
    number: "text-6xl lg:text-7xl",
  },
  {
    place: 1,
    label: "First",
    name: "Keshorn R.",
    points: 1140,
    step: "h-[calc(10rem+var(--edge))] lg:h-[calc(15rem+var(--edge))]",
    number: "text-8xl lg:text-9xl",
  },
  {
    place: 3,
    label: "Third",
    name: "Anneliese D.",
    points: 535,
    step: "h-[calc(5rem+var(--edge))] lg:h-[calc(7rem+var(--edge))]",
    number: "text-5xl lg:text-6xl",
  },
];

/**
 * An example of the board, with made-up names and totals. The page says so beside it.
 * The real top three comes from the `loyalty_leaderboard` database function. The owner wants
 * customers' totals checked before any real names go up.
 */
export function Leaderboard() {
  return (
    <ol className="mx-auto mt-12 grid max-w-4xl grid-cols-3 items-end gap-2 sm:gap-5">
      {PODIUM.map((p) => {
        return (
          <li key={p.place} className="flex min-w-0 flex-col text-center">
            <span className="sr-only">{p.label} place:</span>
            <span className="text-balance px-1 text-lg font-semibold leading-tight [overflow-wrap:anywhere] sm:text-2xl">
              {p.name}
            </span>
            <span className="mt-1 text-base sm:text-lg">{num(p.points)} points</span>
            <span
              aria-hidden
              className={`mt-4 flex items-center justify-center pb-(--edge) rounded-t-2xl border-x border-t border-citrus/70 bg-linear-to-b from-citrus/30 to-transparent sm:rounded-t-3xl ${p.step}`}
            >
              <span className={`foil-text text-display leading-none ${p.number}`}>{p.place}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
