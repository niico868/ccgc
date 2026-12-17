import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Globe, MapPin, MessageCircle, PhoneCall } from "lucide-react";
import { CHRISTMAS, SITE_URL } from "@/lib/site-facts";
import { CHRISTMAS_LUNCH_PRICE, CHRISTMAS_TREATS } from "@/lib/menu-data";
import { ttParts } from "@/lib/fulfillment";
import { Snowfall } from "@/components/site/Snowfall";
import { Garland, Wreath } from "@/components/site/Garland";
import { MenuCard } from "@/components/site/MenuCard";
import { ChristmasLastCall } from "@/components/site/LastCallWidgets";
import { christmasCutoffLabel, christmasDayLabel, openChristmasLunches } from "@/lib/christmas-lunch";
import logoAsset from "@/assets/ccgc-nav-logo.png.asset.json";

const TITLE = "Christmas Menu 2026: Christmas Lunch, Black Rum Cake & Pastelles | Cathy's Clean Green Classics";
const DESC = `Christmas Lunch on Friday 18 December only, at $${CHRISTMAS_LUNCH_PRICE}, plus black rum cake, pastelles, sorrel and the $${CHRISTMAS.package.price} Christmas Package. Fresh from Cathy's kitchen in Trinidad.`;
const URL = `${SITE_URL}/christmas`;

/** Dark gold that passes WCAG AA contrast (about 5:1) on the cream background. */
const GOLD = "text-[#8A6508]";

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

/** One way to order: the site. Cathy confirms on WhatsApp, then pickup. */
const STEPS: { icon: typeof Globe; title: string; body: string }[] = [
  { icon: Globe, title: "1. Order here", body: "Tap Order, make your choices, then add your name and WhatsApp number at checkout." },
  { icon: PhoneCall, title: "2. Cathy confirms", body: "Cathy messages you on WhatsApp to confirm your order, pickup time and payment." },
  { icon: MapPin, title: "3. Pick up in Trincity", body: "Pickup is 2 to 5 PM on your day. Bring your order number. No delivery for Christmas orders." },
];

function SectionTitle({ id, title, children, as: Tag = "h2" }: { id: string; title: string; children?: ReactNode; as?: "h1" | "h2" }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <Tag id={id} className="text-display text-5xl leading-[1.02] text-leaf-deep drop-shadow-[0_2px_0_rgba(201,162,58,0.35)] lg:text-7xl">{title}</Tag>
      <div className="mx-auto mt-4 flex w-48 items-center gap-2" aria-hidden="true">
        <span className="h-px flex-1 bg-[#C9A23A]/70" />
        <span className="h-2.5 w-2.5 rotate-45 bg-[#C9A23A]" />
        <span className="h-px flex-1 bg-[#C9A23A]/70" />
      </div>
      {children && <div className="mt-4 text-base text-brown lg:text-lg">{children}</div>}
    </div>
  );
}

function ChristmasPage() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => setLeft(daysLeft()), []);
  const treatsClosed = left !== null && left < 0;
  const [pkg, ...treats] = CHRISTMAS_TREATS;
  // While a Christmas Lunch is still open, it leads the page: its deadline is the nearest one.
  const lunch = openChristmasLunches()[0];

  const treatsSection = (
      <section id="treats" className={`relative scroll-mt-24 px-4 ${lunch ? "border-t border-[#C9A23A]/30 py-10 lg:py-14" : "pb-10 pt-6 lg:pb-14 lg:pt-10"}`} aria-labelledby="treats-heading">
        {!lunch && <p className="text-center font-script text-5xl text-coral lg:text-6xl">Cathy's</p>}
        <SectionTitle as={lunch ? "h2" : "h1"} id="treats-heading" title="Christmas Treats" />
        <div className="mx-auto mt-5 flex justify-center">
          <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#C9A23A]/50 bg-white/70 px-4 py-2 text-sm font-semibold text-leaf-deep sm:px-5">
            <CalendarDays className={`h-4 w-4 shrink-0 ${GOLD}`} />
            {treatsClosed ? (
              <span>Christmas treat orders are now closed. Thank you!</span>
            ) : (
              <span>
                Treat orders close <span className="sm:hidden">11:59 PM Tue 22 Dec</span>
                <span className="hidden sm:inline">{CHRISTMAS.orderCutoffLabel}</span>
                {left !== null && left >= 0 && <span className={GOLD}> · {left === 0 ? "last day today" : `${left} day${left === 1 ? "" : "s"} left`}</span>}
              </span>
            )}
          </div>
        </div>

        {/* The package comes first */}
        <div className="relative mx-auto mt-10 max-w-xl rounded-[30px] bg-[linear-gradient(135deg,#C9A23A,#F6E7A8,#C9A23A)] p-[2px] shadow-[0_22px_45px_rgba(31,90,53,0.18)]">
          <div className="overflow-hidden rounded-[28px]">
            <MenuCard item={pkg} />
          </div>
        </div>

        {/* Then each treat on its own */}
        <ul className="mx-auto mt-8 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {treats.map((item) => (
            <li key={item.id}>
              <MenuCard item={item} />
            </li>
          ))}
        </ul>
      </section>
  );

  return (
    <div className="relative overflow-x-clip text-foreground">
      <Snowfall tone="light" />
      <Garland />
      <ChristmasLastCall />

      {lunch ? (
        /* Lunch first while it is open: one card, tonight's deadline up top. */
        <section id="lunches" className="relative scroll-mt-24 px-4 pb-10 pt-6 lg:pb-14 lg:pt-10" aria-labelledby="lunches-heading">
          <p className="text-center font-script text-5xl text-coral lg:text-6xl">Cathy's</p>
          <SectionTitle as="h1" id="lunches-heading" title="Christmas Lunch">
            <p>${CHRISTMAS_LUNCH_PRICE} a plate. Pickup {christmasDayLabel(lunch.date!)} in Trincity, 2 to 5 PM.</p>
          </SectionTitle>
          <div className="mx-auto mt-5 flex justify-center">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-coral/50 bg-white/80 px-4 py-2 text-sm font-semibold text-leaf-deep sm:px-5">
              <CalendarDays className="h-4 w-4 shrink-0 text-coral" />
              <span>Orders close {christmasCutoffLabel(lunch.date!)}</span>
            </div>
          </div>
          <div className="mx-auto mt-8 max-w-md">
            <MenuCard item={lunch} />
          </div>
        </section>
      ) : null}

      {treatsSection}

      {/* How to order: one path, three steps */}
      <section className="mx-auto max-w-5xl px-4 py-12" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-display text-center text-3xl text-leaf-deep lg:text-4xl">How it works</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-2xl border border-leaf-soft/25 bg-white/80 p-5 shadow-card">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-leaf-deep text-cream"><Icon className="h-5 w-5" /></div>
              <h3 className="mt-3 text-lg font-semibold text-leaf-deep">{title}</h3>
              <p className="mt-1 text-sm text-brown">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-brown">
          <MessageCircle className="h-4 w-4" /> Questions? Tap "Ask us" at the bottom of the page. Prices in TTD.
        </p>
      </section>

      {/* Closing wreath with Cathy's logo in the middle */}
      <div className="flex justify-center px-4 pb-14 pt-2" aria-hidden="true">
        <div className="relative w-56 sm:w-64 lg:w-72">
          <Wreath className="w-full" />
          <div className="absolute left-1/2 top-1/2 grid aspect-square w-[46%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-cream/95 shadow-[0_6px_18px_rgba(31,90,53,0.18)]">
            <img src={logoAsset.url} alt="" className="h-[80%] w-[80%] object-contain" loading="lazy" />
          </div>
        </div>
      </div>
    </div>
  );
}
