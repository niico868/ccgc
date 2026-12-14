import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Camera, Globe, MessageCircle, PhoneCall } from "lucide-react";
import { CHRISTMAS, SITE_URL } from "@/lib/site-facts";
import { CHRISTMAS_LUNCHES, CHRISTMAS_LUNCH_PRICE, CHRISTMAS_TREATS } from "@/lib/menu-data";
import { ttParts } from "@/lib/fulfillment";
import { Snowfall } from "@/components/site/Snowfall";
import { Garland, Wreath } from "@/components/site/Garland";
import { MenuCard } from "@/components/site/MenuCard";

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

/** What "Or order in chat" sends for each treat; the assistant then asks size, flavour or filling with buttons. */
const ORDER_TEXT: Record<string, string> = {
  "xmas-treat-package": "I'd like the Christmas Package.",
  "xmas-treat-juice": "I'd like to order some Christmas juice.",
  "xmas-treat-pastelles": "I'd like to order pastelles.",
  "xmas-treat-rum-cake": "I'd like to order a Black Rum Cake.",
  "xmas-treat-chow-chow": "I'd like to order Chow Chow and Pepper.",
};
const LUNCH_CHAT_TEXT = "I'd like to order the Christmas Lunch.";

/** Two ways to order, then Cathy confirms. */
const WAYS: { icon: typeof Globe; title: string; body: string }[] = [
  { icon: Globe, title: "Order on the site", body: "Tap ORDER NOW, make your choices and how many, and you go straight to checkout. Lunch is set to Friday 18 December; for treats you pick a day up to the 23rd." },
  { icon: MessageCircle, title: "Or order in the chat", body: "Tap Or order in chat. The assistant asks what you'd like with tap-to-choose answers, then takes your name and WhatsApp." },
];

function SectionTitle({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 id={id} className="text-display text-5xl leading-[1.02] text-leaf-deep drop-shadow-[0_2px_0_rgba(201,162,58,0.35)] lg:text-7xl">{title}</h2>
      <div className="mx-auto mt-4 flex w-48 items-center gap-2" aria-hidden="true">
        <span className="h-px flex-1 bg-[#C9A23A]/70" />
        <span className="h-2.5 w-2.5 rotate-45 bg-[#C9A23A]" />
        <span className="h-px flex-1 bg-[#C9A23A]/70" />
      </div>
      {children && <div className="mt-4 text-base text-brown lg:text-lg">{children}</div>}
    </div>
  );
}

function RealPhotosNote() {
  return (
    <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-leaf-soft">
      <Camera className="h-3.5 w-3.5" /> Actual product photos from Cathy's kitchen
    </p>
  );
}

function ChristmasPage() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => setLeft(daysLeft()), []);
  const treatsClosed = left !== null && left < 0;
  const [pkg, ...treats] = CHRISTMAS_TREATS;

  return (
    <div className="relative overflow-x-clip text-foreground">
      <Snowfall tone="light" />
      <Garland />

      {/* Hero */}
      <section className="relative mx-auto max-w-5xl px-4 pb-4 pt-4 text-center lg:pt-8">
        <Wreath className="absolute -left-6 top-2 hidden w-36 opacity-90 lg:block xl:-left-20 xl:w-44" />
        <Wreath className="absolute -right-6 top-2 hidden w-36 opacity-90 lg:block xl:-right-20 xl:w-44" />
        <p className="font-script text-5xl text-coral lg:text-6xl">Cathy's</p>
        <h1 className="text-display mt-1 text-5xl leading-[1.02] text-leaf-deep lg:text-7xl">Christmas Menu</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-brown">
          <span className="block">Black rum cake, pastelles, sorrel and sauces until the 23rd.</span>
          <span className="mt-1 block">Christmas Lunch on Friday the 18th. Made fresh in Cathy's kitchen.</span>
        </p>
      </section>

      {/* Treats */}
      <section id="treats" className="relative scroll-mt-24 px-4 py-10 lg:py-14" aria-labelledby="treats-heading">
        <SectionTitle id="treats-heading" title="Christmas Treats" />
        <RealPhotosNote />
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
        <div className="relative mx-auto mt-10 max-w-xl rounded-[30px] bg-[linear-gradient(135deg,#C9A23A,#F6E7A8,#C9A23A)] p-[2px] shadow-[0_22px_45px_rgba(31,90,53,0.18)]">
          <div className="overflow-hidden rounded-[28px]">
            <MenuCard item={pkg} chatText={ORDER_TEXT[pkg.id]} />
          </div>
        </div>

        {/* Then each treat on its own */}
        <ul className="mx-auto mt-8 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {treats.map((item) => (
            <li key={item.id}>
              <MenuCard item={item} chatText={ORDER_TEXT[item.id]} />
            </li>
          ))}
        </ul>
      </section>

      {/* Lunch: one card */}
      <section id="lunches" className="relative scroll-mt-24 border-t border-[#C9A23A]/30 px-4 py-10 lg:py-14" aria-labelledby="lunches-heading">
        <SectionTitle id="lunches-heading" title="Christmas Lunch">
          <p className="text-xl font-semibold text-leaf-deep lg:text-2xl">Chicken/Fish <span className={GOLD}>|</span> Ham/Turkey</p>
          <p className="mt-1">Orders close on the 18th.</p>
        </SectionTitle>
        <RealPhotosNote />

        <div className="mx-auto mt-8 max-w-md">
          {CHRISTMAS_LUNCHES.slice(0, 1).map((lunch) => (
            <MenuCard key={lunch.id} item={lunch} chatText={LUNCH_CHAT_TEXT} />
          ))}
        </div>
      </section>

      {/* How to order: two ways, then Cathy confirms */}
      <section className="mx-auto max-w-5xl px-4 py-12" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-display text-center text-3xl text-leaf-deep lg:text-4xl">How to order</h2>
        <p className="mt-2 text-center text-brown">Pick whichever way suits you. Both reach Cathy the same way.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
          {WAYS.map(({ icon: Icon, title, body }, i) => (
            <div key={title} className="contents">
              {i === 1 && (
                <div className="flex items-center justify-center text-sm font-bold uppercase tracking-[0.2em] text-[#B8860B]" aria-hidden="true">or</div>
              )}
              <div className="rounded-2xl border border-leaf-soft/25 bg-white/80 p-5 shadow-card">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-[#C9A23A] text-white"><Icon className="h-5 w-5" /></div>
                <h3 className="mt-3 text-lg font-semibold text-leaf-deep">{title}</h3>
                <p className="mt-1 text-sm text-brown">{body}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-4 flex max-w-xl items-start gap-3 rounded-2xl border border-[#C9A23A]/40 bg-[#FFF6DF] p-5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-leaf-deep text-cream"><PhoneCall className="h-5 w-5" /></div>
          <div>
            <h3 className="text-lg font-semibold text-leaf-deep">Then Cathy confirms</h3>
            <p className="mt-1 text-sm text-brown">Cathy reaches out on WhatsApp to confirm your order, the time for delivery or pickup, and payment.</p>
          </div>
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-brown">
          <MessageCircle className="h-4 w-4" /> Questions? Tap "Ask us" at the bottom of the page. Prices in TTD.
        </p>
      </section>

      <Garland flip />
    </div>
  );
}
