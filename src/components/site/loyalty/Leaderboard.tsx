import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fmtPoints } from "@/lib/loyalty";

type Leader = { place: number; name: string; points: number };

// Second, first, third, so the winner stands in the middle like a podium.
const PODIUM = [
  {
    place: 2,
    label: "Second",
    step: "h-[calc(7rem+var(--edge))] lg:h-[calc(10rem+var(--edge))]",
    number: "text-6xl lg:text-7xl",
  },
  {
    place: 1,
    label: "First",
    step: "h-[calc(10rem+var(--edge))] lg:h-[calc(15rem+var(--edge))]",
    number: "text-8xl lg:text-9xl",
  },
  {
    place: 3,
    label: "Third",
    step: "h-[calc(5rem+var(--edge))] lg:h-[calc(7rem+var(--edge))]",
    number: "text-5xl lg:text-6xl",
  },
];

/** The three customers with the most points. Shows dashes until there are names to show. */
export function Leaderboard() {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  useEffect(() => {
    void Promise.resolve(supabase.rpc("loyalty_leaderboard")).then(({ data }) =>
      setLeaders((data ?? []) as Leader[]),
    );
  }, []);

  return (
    <ol className="mx-auto mt-12 grid max-w-4xl grid-cols-3 items-end gap-2 sm:gap-5">
      {PODIUM.map((p) => {
        const who = leaders.find((l) => l.place === p.place);
        return (
          <li key={p.place} className="flex min-w-0 flex-col text-center">
            <span className="sr-only">{p.label} place:</span>
            <span className="text-balance px-1 text-lg font-semibold leading-tight [overflow-wrap:anywhere] sm:text-2xl">
              {who ? who.name : <Blank />}
            </span>
            <span className="mt-1 text-base sm:text-lg">
              {who ? `${fmtPoints(Number(who.points))} points` : "points"}
            </span>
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

function Blank() {
  return (
    <>
      <span aria-hidden>– – – –</span>
      <span className="sr-only">not decided yet,</span>
    </>
  );
}
