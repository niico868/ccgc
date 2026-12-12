import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarDays, Gift, MessageCircle, ShoppingBag, Sparkles } from "lucide-react";
import { CHRISTMAS, SITE_URL } from "@/lib/site-facts";
import { ttParts } from "@/lib/fulfillment";
import { Snowfall } from "@/components/site/Snowfall";
import { Garland } from "@/components/site/Garland";
import { openChat } from "@/components/site/ChatWidget";
import wa from "@/assets/whatsapp.png";

const TITLE = "Christmas Menu 2026: Black Rum Cake, Pastelles & Sorrel | Cathy's Clean Green Classics";
const DESC = `Order Cathy's Christmas black rum cake, pastelles, sorrel and the $${CHRISTMAS.package.price} Christmas Package in Trinidad. Orders close ${CHRISTMAS.orderCutoffLabel}.`;
const URL = `${SITE_URL}/christmas`;

export const Route = createFileRoute("/christmas")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: ChristmasPage,
});

/** Whole days left to order, counted in Trinidad time (0 on the cutoff day, negative after). */
function daysLeft(now = new Date()) {
  const p = ttParts(now);
  const today = Date.UTC(p.year, p.month - 1, p.day);
  const [y, m, d] = CHRISTMAS.orderCutoff.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - today) / 86_400_000);
}

const money = (n: number) => `$${n}`;
const UNIT_LABEL: Record<string, string> = { "per dozen": "/ doz", "per 2 L": "/ 2L" };

const STEPS: [string, string][] = [
  ["Tell the assistant what you'd like", "Tap Order in chat and say what you want and how many. It answers questions about the menu straight away."],
  ["Add your name and WhatsApp", "Once your order is chosen, pop your name and number in the box at the top of the chat. Only then, and only if you want."],
  ["Cathy confirms", "Cathy reaches out to confirm your order, the date, delivery or pickup, and payment."],
];

function ChristmasPage() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => setLeft(daysLeft()), []);
  const closed = left !== null && left < 0;
  const p = CHRISTMAS.package;

  return (
    <div className="relative overflow-hidden bg-[#14301F] text-cream">
      <Snowfall />

      {/* Hero */}
      <section className="relative">
        <Garland />
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 text-center lg:pb-20 lg:pt-12">
          <p className="font-script text-4xl text-citrus lg:text-5xl">Cathy's</p>
          <h1 className="text-display mt-1 text-5xl leading-[1.02] text-white lg:text-7xl">Christmas Menu</h1>
          <div className="mx-auto mt-5 flex w-44 items-center gap-2" aria-hidden="true">
            <span className="h-px flex-1 bg-citrus/70" />
            <span className="h-2 w-2 rotate-45 bg-citrus" />
            <span className="h-px flex-1 bg-citrus/70" />
          </div>
          <p className="mx-auto mt-5 max-w-xl text-lg text-cream/90">
            Black rum cake, pastelles, sorrel and all the trimmings, made fresh in Cathy's kitchen for your Christmas table.
          </p>

          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-citrus/40 bg-black/25 px-5 py-2 text-sm font-semibold">
            <CalendarDays className="h-4 w-4 text-citrus" />
            {closed ? (
              <span>Christmas orders are now closed. Thank you!</span>
            ) : (
              <span>
                Orders close {CHRISTMAS.orderCutoffLabel}
                {left !== null && left >= 0 && (
                  <span className="text-citrus"> · {left === 0 ? "last day today" : `${left} day${left === 1 ? "" : "s"} left`}</span>
                )}
              </span>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {!closed && (
              <button
                type="button"
                onClick={() => openChat({ text: "I'd like to place a Christmas order." })}
                className="btn-glow btn-glow-warm inline-flex h-12 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#E76F51,#D84A2B)] px-8 text-sm font-semibold text-white"
              >
                <ShoppingBag className="h-4 w-4" /> Order in chat
              </button>
            )}
            <button
              type="button"
              onClick={() => openChat()}
              className="btn-glow btn-glow-light inline-flex h-12 items-center gap-2 rounded-full border border-white bg-white px-7 text-sm font-semibold text-leaf-deep"
            >
              <MessageCircle className="h-4 w-4" /> Ask a question
            </button>
            {/* Always visible, but it opens the chat first: the WhatsApp link is only given once the chat is about an order. */}
            <button
              type="button"
              onClick={() => openChat({ whatsapp: true })}
              className="btn-glow inline-flex h-12 items-center gap-2 rounded-full bg-wa px-6 text-sm font-semibold text-white"
            >
              <img src={wa} alt="" className="h-5 w-5" /> Chat on WhatsApp
            </button>
          </div>
        </div>
      </section>

      {/* Menu */}
      <section className="relative mx-auto max-w-3xl px-4 pb-6" aria-labelledby="menu-heading">
        <div className="rounded-3xl border border-citrus/50 bg-[#1B1712] p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.7)] sm:p-10">
          <h2 id="menu-heading" className="sr-only">Christmas menu and prices</h2>
          <ul className="space-y-5">
            {CHRISTMAS.items.map((item) => (
              <li key={item.id}>
                <div className="flex items-baseline gap-3 text-lg sm:text-xl">
                  <span className="font-semibold text-white">{item.name}</span>
                  <span className="mb-1 flex-1 border-b-2 border-dotted border-cream/25" aria-hidden="true" />
                  <span className="font-bold text-citrus">{money(item.price)}</span>
                  {UNIT_LABEL[item.unit] && <span className="text-sm italic text-cream/60">{UNIT_LABEL[item.unit]}</span>}
                </div>
                {item.note && <p className="mt-0.5 text-sm italic text-cream/60">{item.note}</p>}
              </li>
            ))}
          </ul>

          {/* Package */}
          <div className="relative mt-10 rounded-2xl border border-citrus/50 bg-black/30 px-5 pb-7 pt-14 text-center sm:pt-8">
            <div className="absolute -right-2 -top-9 grid h-20 w-20 rotate-6 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#F6E7A8,#D9B54A)] text-[#1B1712] shadow-lg sm:-right-6 sm:h-28 sm:w-28">
              <div className="leading-none">
                <div className="text-[11px] font-bold tracking-[0.25em]">SAVE</div>
                <div className="text-2xl font-black sm:text-3xl">{money(p.save)}</div>
              </div>
            </div>
            <h3 className="flex items-center justify-center gap-2 text-2xl font-bold text-white sm:text-3xl">
              <Gift className="h-6 w-6 text-citrus" /> {p.name}
            </h3>
            <p className="mt-3">
              <span className="mr-3 text-xl text-cream/50 line-through decoration-coral decoration-2">{money(p.was)}</span>
              <span className="text-display text-5xl text-citrus sm:text-6xl">{money(p.price)}</span>
            </p>
            <p className="mx-auto mt-4 max-w-md text-cream/85">{p.includes.join(" · ")}</p>
            {!closed && (
              <button
                type="button"
                onClick={() => openChat({ text: "I'd like the Christmas Package." })}
                className="btn-glow mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-citrus px-6 text-sm font-bold text-[#1B1712]"
              >
                <Sparkles className="h-4 w-4" /> Get the package
              </button>
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl px-4 py-14" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-display text-center text-3xl text-white lg:text-4xl">How to order</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-cream/15 bg-white/5 p-5">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-citrus text-base font-bold text-[#1B1712]">{i + 1}</div>
              <h3 className="mt-3 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-1 text-sm text-cream/80">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-center text-sm text-cream/60">Prices in TTD. Cathy confirms every order before it is final.</p>
      </section>

      <Garland flip />
    </div>
  );
}
