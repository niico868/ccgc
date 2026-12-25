import { Link } from "@tanstack/react-router";
import { fmtPoints } from "@/lib/loyalty";
import type { ReactNode } from "react";
import type { GreenPoints } from "./useGreenPoints";

const SHOWN = 6;

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-TT", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Port_of_Spain",
  });

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Each of the customer's orders with its points, so they can check the total on their card. */
export function OrdersCheck({ me }: { me: GreenPoints }) {
  const older = me.orders.slice(SHOWN);
  return (
    <div className="min-w-0 lg:col-span-2">
      <h3 className="text-display text-3xl lg:text-4xl">Check it against your orders</h3>
      <ul className="mt-5 divide-y divide-cream/25 border-y border-cream/25">
        {me.orders.slice(0, SHOWN).map((o) => (
          <Row key={o.id} points={o.points}>
            <b className="font-semibold">{day(o.created_at)}</b>
            <span className="block">
              {[
                o.food > 0 && plural(o.food, "salad or meal", "salads and meals"),
                o.drink > 0 && plural(o.drink, "juice or shot", "juices and shots"),
              ]
                .filter(Boolean)
                .join(", ") || "Other items"}
            </span>
          </Row>
        ))}
        {older.length > 0 && (
          <Row points={older.reduce((n, o) => n + o.points, 0)}>
            {plural(older.length, "earlier order", "earlier orders")},{" "}
            <Link
              to="/account"
              className="font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream"
            >
              see them all
            </Link>
          </Row>
        )}
        {me.added > 0 && <Row points={me.added}>Added by our team</Row>}
        <Row points={me.points}>
          <b className="text-xl">Your points so far</b>
        </Row>
      </ul>
    </div>
  );
}

function Row({ points, children }: { points: number; children: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-6 py-4 text-lg">
      <span className="min-w-0">{children}</span>
      <span className="shrink-0 text-display text-3xl text-citrus">{fmtPoints(points)}</span>
    </li>
  );
}
