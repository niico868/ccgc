import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Gift, MessageCircle, ShoppingBag, Sparkles } from "lucide-react";
import { CHRISTMAS, SITE_URL } from "@/lib/site-facts";
import { CHRISTMAS_LUNCHES, CHRISTMAS_LUNCH_PRICE } from "@/lib/menu-data";
import { ttParts } from "@/lib/fulfillment";
import { Snowfall } from "@/components/site/Snowfall";
import { Garland } from "@/components/site/Garland";
import { MenuCard } from "@/components/site/MenuCard";
import { openChat } from "@/components/site/ChatWidget";
import rumCake from "@/assets/christmas-rum-cake.webp";
import pastelles from "@/assets/christmas-pastelles.webp";
import juices from "@/assets/christmas-juices.webp";
import chowChow from "@/assets/christmas-chow-chow.webp";

const TITLE = "Christmas Menu 2026: Christmas Lunch, Black Rum Cake & Pastelles | Cathy's Clean Green Classics";
const DESC = `Christmas Lunch on Friday 18 December only, at $${CHRISTMAS_LUNCH_PRICE}, plus black rum cake, pastelles, sorrel and the $${CHRISTMAS.package.price} Christmas Package. Fresh from Cathy's kitchen in Trinidad.`;
const URL = `${SITE_URL}/christmas`;

/** Yellowish gold that stays readable on the cream background. */
const GOLD = "text-[#B8860B]";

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
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const PHOTOS: Record<string, string> = {
  "juice-2l": juices,
  pastelles,
  "rum-cake": rumCake,
  "chow-chow": chowChow,
};
const UNIT: Record<string, string> = { each: "Each", "per dozen": "A dozen", "per 2 L": "Per 2 L" };
/** What "Order in chat" sends for each treat; the assistant then asks size, flavour or filling with buttons. */
const ORDER_TEXT: Record<string, string> = {
  "juice-2l": "I'd like to order some Christmas juice.",
  pastelles: "I'd like to order pastelles.",
  "rum-cake": "I'd like to order a Black Rum Cake.",
  "chow-chow": "I'd like to order Chow Chow and Pepper.",
};

const STEPS: [string, string][] = [
  ["Treats: order in the chat", "Tap Order in chat. The assistant asks what you'd like with tap-to-choose answers, then asks for your name and WhatsApp at the bottom of the chat."],
  ["Lunch: order on the site", "Tap ORDER NOW, pick turkey or ham and how many, and you go straight to checkout. The date is set to Friday 18 December for you."],
  ["Cathy confirms", "Cathy reaches out on WhatsApp to confirm your order, delivery or pickup, and payment."],
];

function SectionTitle({ id, kicker, title, children }: { id: string; kicker: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className={`text-sm font-bold uppercase tracking-[0.25em] ${GOLD}`}>{kicker}</div>
      <h2 id={id} className="text-display mt-2 text-4xl text-leaf-deep lg:text-5xl">{title}</h2>
      <div className="mx-auto mt-4 flex w-40 items-center gap-2" aria-hidden="true">
        <span className="h-px flex-1 bg-[#C9A23A]/60" />
        <span className="h-2 w-2 rotate-45 bg-[#C9A23A]" />
        <span className="h-px flex-1 bg-[#C9A23A]/60" />
      </div>
      {children && <p className="mt-4 text-base text-brown lg:text-lg">{children}</p>}
    </div>
  );
}

function ChristmasPage() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => setLeft(daysLeft()), []);
  const treatsClosed = left !== null && left < 0;
  const p = CHRISTMAS.package;

  return (
    <div className="relative overflow-x-clip text-foreground">
      <Snowfall tone="light" />
      <Garland />

      {/* Hero */}
      <section className="relative mx-auto max-w-5xl px-4 pb-4 pt-4 text-center lg:pt-8">
        <p className="font-script text-5xl text-coral lg:text-6xl">Cathy's</p>
        <h1 className="text-display mt-1 text-5xl leading-[1.02] text-leaf-deep lg:text-7xl">Christmas Menu</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-brown">
          Black rum cake, pastelles, sorrel and all the trimmings until the 23rd, and a Christmas Lunch on Friday the 18th. Made fresh in Cathy's kitchen.
        </p>
      </section>

      {/* Treats */}
      <section id="treats" className="relative scroll-mt-24 px-4 py-10 lg:py-14" aria-labelledby="treats-heading">
        <SectionTitle id="treats-heading" kicker="Order by 23 December" title="Christmas Treats" />
        <div className="mx-auto mt-5 flex justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#C9A23A]/50 bg-white/70 px-5 py-2 text-sm font-semibold text-leaf-deep">
            <CalendarDays className="h-4 w-4 text-[#B8860B]" />
            {treatsClosed ? (
              <span>Christmas treat orders are now closed. Thank you!</span>
            ) : (
              <span>
                Treat orders close {CHRISTMAS.orderCutoffLabel}
                {left !== null && left >= 0 && <span className={GOLD}> · {left === 0 ? "last day today" : `${left} day${left === 1 ? "" : "s"} left`}</span>}
              </span>
            )}
          </div>
        </div>

        {/* The package comes first */}
        <div className="relative mx-auto mt-10 max-w-xl overflow-hidden rounded-[26px] border-2 border-[#C9A23A]/70 bg-[linear-gradient(180deg,#FFFFFF_0%,#FFF3D6_100%)] p-6 text-center shadow-[0_18px_35px_rgba(31,90,53,0.14)] sm:p-8">
          <div className="absolute right-3 top-3 grid h-20 w-20 rotate-6 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#F6E7A8,#C9A23A)] text-[#1B1712] shadow-lg">
            <div className="leading-none">
              <div className="text-[10px] font-bold tracking-[0.25em]">SAVE</div>
              <div className="text-2xl font-black">{money(p.save)}</div>
            </div>
          </div>
          <h3 className="mt-8 flex items-center justify-center gap-2 text-2xl font-bold text-leaf-deep sm:mt-2"><Gift className="h-6 w-6 text-coral" /> {p.name}</h3>
          <p className="mt-3">
            <span className="mr-3 text-xl text-brown/60 line-through decoration-coral decoration-2">{money(p.was)}</span>
            <span className={`text-display text-5xl ${GOLD}`}>{money(p.price)}</span>
          </p>
          <p className="mx-auto mt-3 max-w-xs text-sm text-brown">{p.includes.join(" · ")}</p>
          {!treatsClosed && (
            <button
              type="button"
              onClick={() => openChat({ text: "I'd like the Christmas Package." })}
              className="btn-glow mx-auto mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] px-7 text-sm font-bold text-white"
            >
              <Sparkles className="h-4 w-4" /> Get the package
            </button>
          )}
        </div>

        {/* Then each treat on its own */}
        <ul className="mx-auto mt-8 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CHRISTMAS.items.map((item) => (
            <li key={item.id} className="card-lift flex flex-col overflow-hidden rounded-[26px] border border-leaf-soft/25 bg-[linear-gradient(180deg,#FFFFFF_0%,#FFF8EA_100%)] shadow-[0_18px_35px_rgba(31,90,53,0.14)]">
              <div className="img-zoom aspect-[4/3] overflow-hidden bg-secondary">
                <img src={PHOTOS[item.id]} alt={item.name} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-display min-w-0 text-xl text-leaf-deep">{item.name}</h3>
                  <span className="shrink-0 text-xl font-bold text-leaf-deep">
                    {item.sizes.length > 0 && <span className="text-xs font-medium text-brown">from </span>}
                    {money(item.price)}
                  </span>
                </div>
                {item.sizes.length > 0 ? (
                  <>
                    <ul className="flex flex-wrap gap-1.5" aria-label="Sizes">
                      {item.sizes.map((s) => (
                        <li key={s.label} className="rounded-full border border-leaf-soft/40 bg-leaf-soft/10 px-2.5 py-0.5 text-xs font-semibold text-leaf-deep">
                          {s.label} · {money(s.price)}
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-brown">Choose your size when you order.</p>
                  </>
                ) : (
                  <p className="text-sm text-brown">
                    <span className="font-semibold">{UNIT[item.unit]}</span>
                    {item.note && <> · {sentence(item.note)}</>}
                  </p>
                )}
                {!treatsClosed && (
                  <button
                    type="button"
                    onClick={() => openChat({ text: ORDER_TEXT[item.id] ?? `I'd like to order ${item.name}.` })}
                    className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-leaf-deep px-5 text-sm font-bold text-cream"
                  >
                    <ShoppingBag className="h-4 w-4" /> Order in chat
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Lunch: one card */}
      <section id="lunches" className="relative scroll-mt-24 border-t border-[#C9A23A]/30 px-4 py-10 lg:py-14" aria-labelledby="lunches-heading">
        <SectionTitle
          id="lunches-heading"
          title="Christmas Lunch"
          kicker={
            <>
              <span className="block">Available 18th December</span>
              <span className="mt-1 block">{money(CHRISTMAS_LUNCH_PRICE)} per lunch</span>
            </>
          }
        >
          Turkey or ham, same price for both. Orders close at 8 AM on the 18th.
        </SectionTitle>

        <div className="mx-auto mt-8 max-w-md">
          {CHRISTMAS_LUNCHES.slice(0, 1).map((lunch) => (
            <MenuCard key={lunch.id} item={lunch} />
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl px-4 py-12" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-display text-center text-3xl text-leaf-deep lg:text-4xl">How to order</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-leaf-soft/25 bg-white/80 p-5 shadow-card">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-[#C9A23A] text-base font-bold text-white">{i + 1}</div>
              <h3 className="mt-3 text-lg font-semibold text-leaf-deep">{title}</h3>
              <p className="mt-1 text-sm text-brown">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-brown">
          <MessageCircle className="h-4 w-4" /> Questions? Tap "Ask us" at the bottom of the page. Prices in TTD.
        </p>
      </section>

      <Garland flip />
    </div>
  );
}
