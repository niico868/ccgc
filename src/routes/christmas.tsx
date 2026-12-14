import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Gift, MessageCircle, ShoppingBag, Sparkles, UtensilsCrossed } from "lucide-react";
import { CHRISTMAS, SITE_URL } from "@/lib/site-facts";
import { CHRISTMAS_LUNCHES, CHRISTMAS_LUNCH_PRICE, CHRISTMAS_LUNCH_PROTEINS } from "@/lib/menu-data";
import { ttParts } from "@/lib/fulfillment";
import { Snowfall } from "@/components/site/Snowfall";
import { Garland } from "@/components/site/Garland";
import { MenuCard } from "@/components/site/MenuCard";
import { openChat } from "@/components/site/ChatWidget";
import wa from "@/assets/whatsapp.png";
import rumCake from "@/assets/christmas-rum-cake.webp";
import pastelles from "@/assets/christmas-pastelles.webp";
import juices from "@/assets/christmas-juices.webp";
import chowChow from "@/assets/christmas-chow-chow.webp";
import lunchPhoto from "@/assets/christmas-lunch.webp";

const TITLE = "Christmas Menu 2026: Christmas Lunches, Black Rum Cake & Pastelles | Cathy's Clean Green Classics";
const DESC = `Christmas Lunch on Friday 18 December only, at $${CHRISTMAS_LUNCH_PRICE}, plus black rum cake, pastelles, sorrel and the $${CHRISTMAS.package.price} Christmas Package. Fresh from Cathy's kitchen in Trinidad.`;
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
      { property: "og:image", content: `${SITE_URL}/og/christmas.png` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: ChristmasPage,
});

/** Whole days left to order treats, counted in Trinidad time (0 on the cutoff day, negative after). */
function daysLeft(now = new Date()) {
  const p = ttParts(now);
  const today = Date.UTC(p.year, p.month - 1, p.day);
  const [y, m, d] = CHRISTMAS.orderCutoff.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - today) / 86_400_000);
}

const money = (n: number) => `$${n}`;
const PHOTOS: Record<string, string> = {
  "rum-cake-9": rumCake,
  "rum-cake-12": rumCake,
  pastelles,
  "juice-2l": juices,
  "chow-chow": chowChow,
};
const UNIT: Record<string, string> = { each: "", "per dozen": "a dozen", "per 2 L": "per 2 L" };

const STEPS: [string, string][] = [
  ["Lunches: order on the site", "Tap ORDER NOW, pick your protein and how many, then check out as usual. The lunch sets the date for you."],
  ["Treats: order in the chat", "Tell the assistant which treats and how many. Add your name and WhatsApp in the box at the top of the chat when you're ready."],
  ["Cathy confirms", "Cathy reaches out on WhatsApp to confirm your order, delivery or pickup, and payment."],
];

function SectionTitle({ id, kicker, title, children }: { id: string; kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-citrus">{kicker}</p>
      <h2 id={id} className="text-display mt-2 text-4xl text-white lg:text-5xl">{title}</h2>
      <div className="mx-auto mt-4 flex w-40 items-center gap-2" aria-hidden="true">
        <span className="h-px flex-1 bg-[#C9A23A]/60" />
        <span className="h-2 w-2 rotate-45 bg-[#C9A23A]" />
        <span className="h-px flex-1 bg-[#C9A23A]/60" />
      </div>
      {children && <p className="mt-4 text-base text-cream/85 lg:text-lg">{children}</p>}
    </div>
  );
}

function ChristmasPage() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => setLeft(daysLeft()), []);
  const treatsClosed = left !== null && left < 0;
  const p = CHRISTMAS.package;
  const proteins = `${CHRISTMAS_LUNCH_PROTEINS.slice(0, -1).join(", ").toLowerCase()} or ${CHRISTMAS_LUNCH_PROTEINS[CHRISTMAS_LUNCH_PROTEINS.length - 1].toLowerCase()}`;

  return (
    <div className="relative overflow-hidden bg-[#14301F] text-cream">
      <Snowfall />
      <Garland />

      {/* Hero */}
      <section className="relative mx-auto max-w-5xl px-4 pb-12 pt-4 text-center lg:pb-16 lg:pt-8">
        <p className="font-script text-5xl text-citrus lg:text-6xl">Cathy's</p>
        <h1 className="text-display mt-1 text-5xl leading-[1.02] text-white lg:text-7xl">Christmas Menu</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-cream/90">
          Christmas Lunch, one day only: Friday the 18th. Plus black rum cake, pastelles, sorrel and all the trimmings until the 23rd, made fresh in Cathy's kitchen.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a href="#lunches" className="btn-glow btn-glow-warm inline-flex h-12 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] px-8 text-sm font-semibold text-white">
            <UtensilsCrossed className="h-4 w-4" /> Christmas Lunch, Fri 18th
          </a>
          <a href="#treats" className="btn-glow btn-glow-light inline-flex h-12 items-center gap-2 rounded-full border border-white bg-white px-7 text-sm font-semibold text-leaf-deep">
            <Gift className="h-4 w-4" /> Christmas treats
          </a>
          {/* Always visible, but it opens the chat first: the WhatsApp link is only given once the chat is about an order. */}
          <button
            type="button"
            onClick={() => openChat({ whatsapp: true })}
            className="btn-glow inline-flex h-12 items-center gap-2 rounded-full bg-wa px-6 text-sm font-semibold text-white"
          >
            <img src={wa} alt="" className="h-5 w-5" /> Chat on WhatsApp
          </button>
        </div>
      </section>

      {/* Treats */}
      <section id="treats" className="relative scroll-mt-24 px-4 py-12 lg:py-16" aria-labelledby="treats-heading">
        <SectionTitle id="treats-heading" kicker="Order by 23 December" title="Christmas Treats">
          The Christmas table classics, by the cake, the dozen and the bottle.
        </SectionTitle>
        <div className="mx-auto mt-5 flex justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-citrus/40 bg-black/25 px-5 py-2 text-sm font-semibold text-cream">
            <CalendarDays className="h-4 w-4 text-citrus" />
            {treatsClosed ? (
              <span>Christmas treat orders are now closed. Thank you!</span>
            ) : (
              <span>
                Treat orders close {CHRISTMAS.orderCutoffLabel}
                {left !== null && left >= 0 && <span className="text-citrus"> · {left === 0 ? "last day today" : `${left} day${left === 1 ? "" : "s"} left`}</span>}
              </span>
            )}
          </div>
        </div>

        <ul className="mx-auto mt-10 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CHRISTMAS.items.map((item) => (
            <li key={item.id} className="card-lift flex flex-col overflow-hidden rounded-[26px] border border-citrus/40 bg-[#1B1712] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]">
              <div className="img-zoom aspect-[4/3] overflow-hidden bg-secondary">
                <img src={PHOTOS[item.id]} alt={item.name} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-display text-xl text-white">{item.name}</h3>
                  <span className="text-xl font-bold text-citrus">{money(item.price)}</span>
                </div>
                {(UNIT[item.unit] || item.note) && (
                  <p className="text-sm italic text-cream/65">{[UNIT[item.unit], item.note].filter(Boolean).join(" · ")}</p>
                )}
                {!treatsClosed && (
                  <button
                    type="button"
                    onClick={() => openChat({ text: `I'd like to order the ${item.name}.` })}
                    className="mt-auto inline-flex h-10 items-center justify-center gap-2 self-start rounded-full bg-citrus px-5 text-sm font-bold text-[#1B1712]"
                  >
                    <ShoppingBag className="h-4 w-4" /> Order in chat
                  </button>
                )}
              </div>
            </li>
          ))}

          {/* Package */}
          <li className="relative flex flex-col justify-center overflow-hidden rounded-[26px] border-2 border-citrus/60 bg-black/30 p-6 text-center shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]">
            <div className="absolute right-3 top-3 grid h-20 w-20 rotate-6 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#F6E7A8,#C9A23A)] text-[#1B1712] shadow-lg">
              <div className="leading-none">
                <div className="text-[10px] font-bold tracking-[0.25em]">SAVE</div>
                <div className="text-2xl font-black">{money(p.save)}</div>
              </div>
            </div>
            <h3 className="mt-6 flex items-center justify-center gap-2 text-2xl font-bold text-white"><Gift className="h-6 w-6 text-citrus" /> {p.name}</h3>
            <p className="mt-3">
              <span className="mr-3 text-xl text-cream/50 line-through decoration-coral decoration-2">{money(p.was)}</span>
              <span className="text-display text-5xl text-citrus">{money(p.price)}</span>
            </p>
            <p className="mx-auto mt-3 max-w-xs text-sm text-cream/85">{p.includes.join(" · ")}</p>
            {!treatsClosed && (
              <button
                type="button"
                onClick={() => openChat({ text: "I'd like the Christmas Package." })}
                className="btn-glow mx-auto mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] px-6 text-sm font-bold text-white"
              >
                <Sparkles className="h-4 w-4" /> Get the package
              </button>
            )}
          </li>
        </ul>
      </section>

      {/* Lunches: same weight as the treats */}
      <section id="lunches" className="relative scroll-mt-24 border-t border-citrus/25 bg-[#10281A] px-4 py-12 lg:py-16" aria-labelledby="lunches-heading">
        <SectionTitle id="lunches-heading" kicker={`${money(CHRISTMAS_LUNCH_PRICE)} per lunch`} title="Christmas Lunch">
          One day only: Friday 18 December. Choose {proteins}, same price for every protein. Orders close at 8 AM on the 18th.
        </SectionTitle>

        <div className="mx-auto mt-10 grid max-w-6xl items-stretch gap-6 md:grid-cols-2 lg:grid-cols-[1.05fr_1fr_1fr]">
          <figure className="overflow-hidden rounded-[26px] border border-citrus/40 bg-[#1B1712] shadow-[0_18px_35px_rgba(31,90,53,0.12)] md:col-span-2 lg:col-span-1">
            <img src={lunchPhoto} alt="Cathy's Christmas lunch with sliced turkey, a pastelle, rice, salad, tomato, vegetables and cranberry sauce" loading="lazy" className="aspect-[4/3] h-full w-full object-cover lg:aspect-auto" />
          </figure>
          {CHRISTMAS_LUNCHES.map((lunch) => (
            <div key={lunch.id} className="text-foreground">
              <MenuCard item={lunch} />
            </div>
          ))}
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
        <p className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-cream/60">
          <MessageCircle className="h-4 w-4" /> Questions? Tap "Ask us" at the bottom of the page. Prices in TTD.
        </p>
      </section>

      <Garland flip />
    </div>
  );
}
