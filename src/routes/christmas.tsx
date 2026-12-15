import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Check, ChevronDown, Clock, Gift, MessageCircle, ShoppingBag, Sparkles, UtensilsCrossed } from "lucide-react";
import { CHRISTMAS, SITE_URL } from "@/lib/site-facts";
import { CHRISTMAS_LUNCHES, CHRISTMAS_LUNCH_PRICE, CHRISTMAS_LUNCH_PROTEINS, dishPath } from "@/lib/menu-data";
import { ttParts } from "@/lib/fulfillment";
import { TREATS, fromPrice, msUntilTT, orderCount, orderTotal, splitCountdown, treatsOpen, type TreatKey, type TreatLine } from "@/lib/christmas-treats";
import { Snowfall } from "@/components/site/Snowfall";
import { Garland } from "@/components/site/Garland";
import { ImageLightbox } from "@/components/site/ImageLightbox";
import { ChristmasOrderSheet } from "@/components/site/ChristmasOrderSheet";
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
const LUNCH = CHRISTMAS_LUNCHES[0];
const LUNCH_DATE = LUNCH?.date ?? "2026-12-18";
/** Lunch orders close at 8 AM on the day, like every order. */
const LUNCH_CLOSE_HOUR = 8;
const PHOTOS: Record<TreatKey, string> = {
  package: rumCake,
  "rum-cake": rumCake,
  pastelles,
  juice: juices,
  "chow-chow": chowChow,
};
const ORDER_KEY = "ccgc-xmas-order-v1";

/** Ticks once a second on the client; null during server render so the HTML matches. */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function SectionTitle({ id, kicker, title, children }: { id: string; kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-citrus">{kicker}</p>
      <h2 id={id} className="text-display mt-2 text-4xl text-white lg:text-5xl">{title}</h2>
      <div className="mx-auto mt-4 flex w-40 items-center gap-2" aria-hidden="true">
        <span className="h-px flex-1 bg-citrus/50" />
        <span className="h-2 w-2 rotate-45 bg-citrus" />
        <span className="h-px flex-1 bg-citrus/50" />
      </div>
      {children && <p className="mt-4 text-base text-cream/85 lg:text-lg">{children}</p>}
    </div>
  );
}

function CountdownTiles({ ms, big = false }: { ms: number | null; big?: boolean }) {
  const t = splitCountdown(ms ?? 0);
  const cells: [string, number][] = [["Days", t.days], ["Hours", t.hours], ["Mins", t.minutes], ["Secs", t.seconds]];
  return (
    <div className={`grid grid-cols-4 ${big ? "gap-2 sm:gap-4" : "gap-1.5"}`} role="timer" aria-live="off">
      {cells.map(([label, n]) => (
        <div
          key={label}
          className={`rounded-2xl text-center ${big ? "bg-[linear-gradient(180deg,#D9343A,#8E0C11)] px-1 py-3 shadow-[0_18px_40px_-18px_rgba(217,52,58,0.9)] sm:py-5" : "bg-black/30 px-1 py-2"}`}
        >
          <div className={`font-black tabular-nums leading-none text-white ${big ? "text-4xl sm:text-6xl" : "text-xl"}`}>
            {ms === null ? "--" : String(n).padStart(2, "0")}
          </div>
          <div className={`mt-1 font-bold uppercase tracking-[0.18em] ${big ? "text-[10px] text-white/85 sm:text-xs" : "text-[9px] text-cream/70"}`}>{label}</div>
        </div>
      ))}
    </div>
  );
}

const STEPS: { icon: typeof Gift; title: string; body: string }[] = [
  { icon: Gift, title: "Pick your treats", body: "Tap Order on the package or any treat. Choose the size, flavour and how many." },
  { icon: ShoppingBag, title: "Send your order", body: "Add your name and WhatsApp number, pickup or delivery, and the day you'd like. No payment now." },
  { icon: MessageCircle, title: "Cathy confirms", body: "Cathy messages you on WhatsApp to confirm the day, delivery and payment." },
];

const KEY_DATES: { date: string; title: string; body: string; tone: "past" | "red" | "gold" | "green" }[] = [
  { date: "Fri 11 Dec", title: "Salads & meals pause", body: "Last regular delivery day", tone: "past" },
  { date: "Fri 18 Dec", title: "Christmas Lunch", body: "One day only. Orders close 8 AM", tone: "red" },
  { date: "Wed 23 Dec", title: "Last day for treats", body: "Package, rum cake, pastelles, juices", tone: "gold" },
  { date: "Mon 4 Jan", title: "Salads are back", body: "Regular menu returns", tone: "green" },
];

function ChristmasPage() {
  const now = useNow();
  const left = now ? daysLeft(now) : null;
  const open = now ? treatsOpen(now) : true;
  const lunchMs = now ? msUntilTT(LUNCH_DATE, LUNCH_CLOSE_HOUR, now) : null;
  const lunchOpen = lunchMs === null || lunchMs > 0;
  const p = CHRISTMAS.package;
  const proteins = `${CHRISTMAS_LUNCH_PROTEINS.slice(0, -1).join(", ").toLowerCase()} or ${CHRISTMAS_LUNCH_PROTEINS[CHRISTMAS_LUNCH_PROTEINS.length - 1].toLowerCase()}`;

  // The treat order lives on this page (kept for the browser tab session).
  const [lines, setLinesState] = useState<TreatLine[]>([]);
  const [sheet, setSheet] = useState<{ open: boolean; focus: TreatKey | null }>({ open: false, focus: null });
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(ORDER_KEY) ?? "[]");
      if (Array.isArray(saved)) setLinesState(saved);
    } catch {
      /* start empty */
    }
  }, []);
  const setLines = useCallback((fn: (l: TreatLine[]) => TreatLine[]) => {
    setLinesState((prev) => {
      const next = fn(prev);
      try {
        sessionStorage.setItem(ORDER_KEY, JSON.stringify(next));
      } catch {
        /* fine */
      }
      return next;
    });
  }, []);
  const order = (focus: TreatKey) => setSheet({ open: true, focus });
  const closeSheet = useCallback(() => setSheet((s) => ({ ...s, open: false })), []);
  const count = orderCount(lines);
  const [photo, setPhoto] = useState<{ src: string; alt: string } | null>(null);
  const closePhoto = useCallback(() => setPhoto(null), []);
  const zoom = (src: string, alt: string) => () => setPhoto({ src, alt });

  return (
    <div className="relative overflow-hidden bg-[#14301F] text-cream">
      <Snowfall />
      <Garland />

      {/* Hero: no links up here, just what's on and how long it lasts. */}
      <section className="relative mx-auto max-w-5xl px-4 pb-10 pt-4 text-center lg:pb-14 lg:pt-8">
        <p className="font-script text-5xl text-citrus lg:text-6xl">Cathy's</p>
        <h1 className="text-display mt-1 text-5xl leading-[1.02] text-white lg:text-7xl">Christmas Menu</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-cream/90">
          The Christmas Package, black rum cake, pastelles, sorrel and a one-day Christmas Lunch. Made fresh in Cathy's kitchen and ordered right here.
        </p>

        <ul className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
          <li className="rounded-2xl border border-citrus/40 bg-black/25 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-citrus">Christmas Package</p>
            <p className="mt-1 text-2xl font-black text-white">{money(p.price)} <span className="text-sm font-semibold text-cream/60 line-through">{money(p.was)}</span></p>
            <p className="text-xs text-cream/70">Save {money(p.save)}</p>
          </li>
          <li className="rounded-2xl border border-coral/60 bg-[#8E0C11]/40 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white">Christmas Lunch ends</p>
            <p className="mt-1 text-2xl font-black text-white">Fri 18 Dec</p>
            <p className="text-xs text-cream/80">
              {lunchMs === null ? " " : lunchOpen ? `${splitCountdown(lunchMs).days}d ${splitCountdown(lunchMs).hours}h left to order` : "Orders closed"}
            </p>
          </li>
          <li className="rounded-2xl border border-citrus/40 bg-black/25 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-citrus">Treat orders close</p>
            <p className="mt-1 text-2xl font-black text-white">Wed 23 Dec</p>
            <p className="text-xs text-cream/70">
              {left === null ? " " : left < 0 ? "Orders closed" : left === 0 ? "Last day today" : `${left} day${left === 1 ? "" : "s"} left`}
            </p>
          </li>
        </ul>
        <p className="mt-8 flex flex-col items-center gap-1 text-xs font-semibold uppercase tracking-[0.25em] text-cream/60" aria-hidden="true">
          Scroll to order <ChevronDown className="h-5 w-5 animate-bounce text-citrus" />
        </p>
      </section>

      {/* 1. The package comes first */}
      <section id="package" className="relative scroll-mt-24 px-4 pb-14 lg:pb-20" aria-labelledby="package-heading">
        <div className="relative mx-auto grid max-w-6xl overflow-hidden rounded-[30px] border-2 border-citrus/60 bg-[#1B1712] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)] lg:grid-cols-[1.1fr_1fr]">
          <div className="grid grid-cols-2 gap-1 bg-black/40 p-1">
            {([[rumCake, "Black rum cake"], [pastelles, "Pastelles"], [juices, "Christmas juices"], [chowChow, "Chow chow"]] as const).map(([src, alt], i) => (
              <button key={alt} type="button" onClick={zoom(src, alt)} aria-label={`See the ${alt.toLowerCase()} photo`} className="img-zoom overflow-hidden rounded-[22px]">
                <img src={src} alt={alt} loading={i < 2 ? "eager" : "lazy"} className="aspect-square h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="relative flex flex-col justify-center p-6 sm:p-10">
            <div className="absolute right-4 top-4 grid h-20 w-20 rotate-6 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#F6E7A8,#C9A23A)] text-[#1B1712] shadow-lg sm:h-24 sm:w-24">
              <div className="text-center leading-none">
                <div className="text-[10px] font-bold tracking-[0.25em]">SAVE</div>
                <div className="text-2xl font-black sm:text-3xl">{money(p.save)}</div>
              </div>
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-citrus">Best value · start here</p>
            <h2 id="package-heading" className="text-display mt-2 pr-20 text-4xl text-white lg:text-5xl">{p.name}</h2>
            <p className="mt-3">
              <span className="text-display text-6xl text-citrus">{money(p.price)}</span>
              <span className="ml-3 text-xl text-cream/50 line-through decoration-coral decoration-2">{money(p.was)}</span>
            </p>
            <ul className="mt-5 space-y-2 text-base text-cream/90">
              {p.includes.map((x) => (
                <li key={x} className="flex items-start gap-2.5">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-citrus" /> <span className="first-letter:uppercase">{x}</span>
                </li>
              ))}
            </ul>
            {open ? (
              <button
                type="button"
                onClick={() => order("package")}
                className="btn-glow btn-glow-warm mt-7 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] px-8 text-base font-bold text-white sm:w-auto sm:self-start"
              >
                <Sparkles className="h-5 w-5" /> Order the package
              </button>
            ) : (
              <p className="mt-7 font-semibold text-cream/70">Christmas treat orders are closed. Thank you!</p>
            )}
            <p className="mt-3 text-xs text-cream/60">Choose your juice and sauce when you order. Order by {CHRISTMAS.orderCutoffLabel}.</p>
          </div>
        </div>
      </section>

      {/* 2. The treats, one by one */}
      <section id="treats" className="relative scroll-mt-24 border-t border-citrus/20 px-4 py-14 lg:py-20" aria-labelledby="treats-heading">
        <SectionTitle id="treats-heading" kicker="Order by 23 December" title="Christmas Treats">
          Or build your own table, one treat at a time.
        </SectionTitle>
        <ul className="mx-auto mt-10 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TREATS.filter((t) => t.key !== "package").map((t) => (
            <li key={t.key} className="card-lift flex flex-col overflow-hidden rounded-[26px] border border-citrus/40 bg-[#1B1712] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]">
              <button type="button" onClick={zoom(PHOTOS[t.key], t.name)} aria-label={`See the ${t.name} photo`} className="img-zoom block aspect-[4/3] overflow-hidden bg-secondary">
                <img src={PHOTOS[t.key]} alt={t.name} loading="lazy" className="h-full w-full object-cover" />
              </button>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <h3 className="text-display text-2xl text-white">{t.name}</h3>
                <p className="text-sm text-cream/75">{t.blurb}</p>
                <p className="mt-1 text-sm text-cream/70">
                  {t.sizes.length > 1 ? (
                    t.sizes.map((s) => (
                      <span key={s.id} className="mr-3 whitespace-nowrap">
                        {s.label} <b className="text-lg text-citrus">{money(s.price)}</b>
                      </span>
                    ))
                  ) : (
                    <>
                      <b className="text-lg text-citrus">{money(fromPrice(t))}</b> {t.unit}
                    </>
                  )}
                </p>
                {open && (
                  <button
                    type="button"
                    onClick={() => order(t.key)}
                    className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-citrus px-5 text-sm font-bold text-[#1B1712] transition hover:brightness-105"
                  >
                    <ShoppingBag className="h-4 w-4" /> Order
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. How to order, and how long things last */}
      <section className="relative border-t border-citrus/20 bg-[#10281A] px-4 py-14 lg:py-20" aria-labelledby="how-heading">
        <SectionTitle id="how-heading" kicker="Easy as 1, 2, 3" title="How to order" />
        <ol className="mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="relative rounded-3xl border border-cream/15 bg-white/5 p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-citrus text-[#1B1712]"><Icon className="h-6 w-6" /></span>
                <span className="text-display text-4xl text-citrus/40">{i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-1 text-sm text-cream/80">{body}</p>
            </li>
          ))}
        </ol>

        <h3 className="mt-14 text-center text-xs font-bold uppercase tracking-[0.3em] text-citrus">Key dates</h3>
        <ol className="mx-auto mt-6 grid max-w-5xl grid-cols-2 gap-3 lg:grid-cols-4">
          {KEY_DATES.map((d) => (
            <li
              key={d.date}
              className={`rounded-2xl border p-4 ${
                d.tone === "red"
                  ? "border-coral/70 bg-[#8E0C11]/40"
                  : d.tone === "gold"
                    ? "border-citrus/60 bg-citrus/10"
                    : d.tone === "green"
                      ? "border-leaf-soft/50 bg-leaf-soft/10"
                      : "border-cream/15 bg-white/5 opacity-70"
              }`}
            >
              <p className="flex items-center gap-1.5 text-sm font-black text-white"><CalendarDays className="h-4 w-4 text-citrus" /> {d.date}</p>
              <p className="mt-1 text-sm font-semibold text-cream">{d.title}</p>
              <p className="text-xs text-cream/65">{d.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. Christmas Lunch last, with the countdown */}
      <section id="lunches" className="relative scroll-mt-24 border-t border-citrus/20 px-4 py-14 lg:py-20" aria-labelledby="lunches-heading">
        <SectionTitle id="lunches-heading" kicker={`One day only · ${money(CHRISTMAS_LUNCH_PRICE)} per lunch`} title="Christmas Lunch">
          Friday 18 December. Choose {proteins}, same price for every protein. Orders close at 8 AM on the 18th.
        </SectionTitle>

        <div className="mx-auto mt-8 max-w-2xl">
          <p className="mb-3 flex items-center justify-center gap-2 text-sm font-bold uppercase tracking-[0.25em] text-white">
            <Clock className="h-4 w-4 text-coral" /> {lunchOpen ? "Lunch orders close in" : "Christmas Lunch orders are closed"}
          </p>
          {lunchOpen && <CountdownTiles ms={lunchMs} big />}
        </div>

        {LUNCH && (
          <article className="mx-auto mt-10 grid max-w-4xl overflow-hidden rounded-[30px] border-2 border-coral/60 bg-[#1B1712] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)] md:grid-cols-2">
            <button type="button" onClick={zoom(lunchPhoto, LUNCH.name)} aria-label="See the Christmas Lunch photo" className="img-zoom block overflow-hidden">
              <img src={lunchPhoto} alt="Cathy's Christmas lunch with sliced turkey, a pastelle, rice, salad, tomato, vegetables and cranberry sauce" loading="lazy" className="aspect-[4/3] h-full w-full object-cover md:aspect-auto" />
            </button>
            <div className="flex flex-col p-6 sm:p-8">
              <p className="inline-flex self-start rounded-full bg-coral/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-white">Ends Friday 18 December</p>
              <h3 className="text-display mt-3 text-3xl text-white">{LUNCH.name}</h3>
              <p className="mt-1 text-3xl font-black text-citrus">{money(CHRISTMAS_LUNCH_PRICE)} <span className="text-sm font-semibold text-cream/60">per lunch</span></p>
              <p className="mt-3 text-sm text-cream/80">{LUNCH.description}</p>
              <p className="mt-3 text-sm text-cream/70">Choose {proteins} on the next page.</p>
              {lunchOpen ? (
                <Link
                  to={dishPath(LUNCH)}
                  className="btn-glow btn-glow-warm mt-6 inline-flex h-14 items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] px-8 text-base font-bold text-white"
                >
                  <UtensilsCrossed className="h-5 w-5" /> Order Christmas Lunch
                </Link>
              ) : (
                <p className="mt-6 font-semibold text-cream/70">Christmas Lunch orders are closed. Thank you!</p>
              )}
              <p className="mt-3 text-xs text-cream/60">Pickup for any number. Delivery from 5 lunches.</p>
            </div>
          </article>
        )}
        <p className="mt-10 flex items-center justify-center gap-2 text-center text-sm text-cream/60">
          <MessageCircle className="h-4 w-4" /> Questions? Tap "Ask us" at the bottom of the page. Prices in TTD.
        </p>
      </section>

      <Garland flip />

      {/* Sticky order bar once treats are in the order */}
      {count > 0 && !sheet.open && (
        <div className="fixed bottom-4 left-[8.25rem] right-3 z-40 sm:left-auto sm:right-5">
          <button
            type="button"
            onClick={() => setSheet({ open: true, focus: null })}
            className="flex h-12 w-full items-center justify-between gap-3 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] pl-5 pr-2 text-sm font-bold text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)] sm:w-auto"
          >
            <span className="truncate">{count} item{count === 1 ? "" : "s"} · {money(orderTotal(lines))}</span>
            <span className="rounded-full bg-white px-4 py-2 text-[#A50F14]">Review</span>
          </button>
        </div>
      )}

      <ImageLightbox src={photo?.src ?? null} alt={photo?.alt ?? ""} onClose={closePhoto} />
      <ChristmasOrderSheet open={sheet.open} focus={sheet.focus} lines={lines} setLines={setLines} onClose={closeSheet} />
    </div>
  );
}
