import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Garland } from "@/components/site/Garland";
import { LightString } from "@/components/site/HolidayDecor";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { waLink } from "@/lib/whatsapp";
import { fmtPoints, pointsFor, POINTS_PER_DRINK_BATCH, POINTS_PER_FOOD_BATCH } from "@/lib/loyalty";

const TITLE = "Green Points: Rewards in 2027 | Cathy's Clean Green Classics";
const DESC =
  "Your Green Points become redeemable in 2027. See how salads, meals and cold-pressed juices earn points, and work out what your order adds up to.";
const URL = "https://cathyscleangreenclassics.com/loyalty";
const OG_IMAGE = "https://cathyscleangreenclassics.com/og/loyalty.jpg";

export const Route = createFileRoute("/loyalty")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: "Big News! Our loyalty rewards arrive in 2027" },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: LoyaltyPage,
});

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4";

const EARN = [
  {
    image: "/loyalty/bowls.webp",
    alt: "Grilled salad bowl and Mediterranean chicken bowl",
    points: POINTS_PER_FOOD_BATCH,
    every: "for every 5 salads or meals",
    note: "Mix them any way you like. Ten in one order earns 20.",
  },
  {
    image: "/loyalty/juices.webp",
    alt: "Six cold-pressed juices, watermelon and beetroot",
    points: POINTS_PER_DRINK_BATCH,
    every: "for every 6 juices or shots",
    note: "Any flavours count. Twelve in one order earns 11.",
  },
];

const LINK = "font-semibold text-leaf-deep underline underline-offset-4";

const QUESTIONS: { q: string; a: ReactNode }[] = [
  {
    q: "How do I see how many points I have?",
    a: (
      <>
        Sign in with Google or your email, then open{" "}
        <Link to="/account" className={LINK}>
          My Account
        </Link>
        . Your total is there, with the points from each order.
      </>
    ),
  },
  {
    q: "What if I ordered without signing in?",
    a: (
      <>
        Those orders don't show on your account.{" "}
        <a
          href={waLink(
            "Hi! I ordered without signing in and I'd like to ask about my Green Points.",
          )}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          Message us on WhatsApp
        </a>{" "}
        with the name and number you used, and we'll check for you.
      </>
    ),
  },
  {
    q: "When can I use my points?",
    a: "We plan to start rewarding points in 2027. The date and the rewards list will be posted on this page.",
  },
  {
    q: "Why did 7 salads earn the same as 5?",
    a: "Points are counted on full sets in each order: 5 salads or meals, or 6 juices or shots. Add 3 more to those 7 and you'd earn 20.",
  },
  {
    q: "Can I swap points for cash?",
    a: "No, points have no cash value. Cancelled orders don't earn points either.",
  },
];

function LoyaltyPage() {
  return (
    <>
      {/* Same look as the season's greetings graphic: green satin, garland and gold foil lettering. */}
      <section className="relative isolate overflow-hidden bg-leaf-deep text-cream">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[url(/holiday/green-satin.webp)] bg-cover bg-center"
        />
        <Garland className="absolute inset-x-0 top-0 lg:h-28" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-20 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:px-8 lg:pb-20 lg:pt-32">
          <div className="hero-in min-w-0 text-center">
            <h1>
              <span className="foil-text -my-4 block font-script text-[5.6rem] leading-none sm:text-[8rem] lg:text-[10rem]">
                Big News!
              </span>
              <span className="mx-auto mt-2 block max-w-xl text-display text-[2.1rem] leading-[1.1] lg:text-5xl">
                Our loyalty rewards arrive in 2027
              </span>
            </h1>
            <Ornament className="mt-6 justify-center" />
            <p className="mx-auto mt-5 max-w-md text-balance text-lg leading-relaxed">
              Your Green Points are already adding up with every order.
            </p>
            <a
              href="#how-points-work"
              className={`btn-glow btn-glow-warm mt-6 inline-flex h-12 items-center rounded-full bg-citrus px-8 text-base font-semibold text-charcoal-green ${FOCUS} focus-visible:outline-cream`}
            >
              See how points add up
            </a>
          </div>
          <PointsCard />
        </div>
      </section>

      <section className="texture-paper py-14 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 lg:px-8">
          <div className="gold-frame relative rounded-3xl bg-card px-6 py-12 text-center shadow-soft sm:px-14 lg:py-16">
            <h2 className="text-balance text-display text-4xl leading-tight text-leaf-deep lg:text-6xl">
              You asked about your points
            </h2>
            <Ornament className="mt-6 justify-center" />
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed">
              Quite a few of you have been asking, and we were so excited to hear it. Doing this
              properly took some figuring out and preparation, but your points have stayed on our
              minds.
            </p>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed">
              We plan to start rewarding them in 2027. This page shows you how points work, how to
              add yours up and where to see your balance.
            </p>
          </div>
        </div>
      </section>

      <section id="how-points-work" className="texture-leaf scroll-mt-24 py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <Heading>How points add up</Heading>
          <div className="mt-10 grid gap-7 md:grid-cols-2 lg:gap-10">
            {EARN.map((e) => (
              <div
                key={e.every}
                className="card-lift relative min-w-0 overflow-hidden rounded-3xl border border-citrus/60 bg-white shadow-soft"
              >
                <LightString className="absolute inset-x-0 top-0 z-[5]" />
                <img
                  src={e.image}
                  alt={e.alt}
                  width={1200}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex items-center gap-5 border-t border-citrus/50 bg-linear-to-br from-cream to-secondary px-6 py-6 sm:gap-7 sm:px-8">
                  <div className="text-display text-7xl leading-none text-leaf-deep lg:text-8xl">
                    {fmtPoints(e.points)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold leading-snug text-leaf-deep">
                      points {e.every}
                    </p>
                    <p className="mt-1 text-base text-brown">{e.note}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Calculator />

      <section className="texture-gold overflow-hidden py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 md:grid-cols-2 lg:gap-16 lg:px-8">
          <div className="min-w-0">
            <Heading>What can you get for them?</Heading>
            <p className="mt-7 max-w-lg text-lg leading-relaxed">
              We're finishing the rewards list now, and it will be posted right here. Until then,
              sign in before you order so your points land on your account.
            </p>
            <Link
              to="/salads"
              className={`btn-glow mt-8 inline-flex h-12 items-center rounded-full bg-leaf-deep px-8 text-base font-semibold text-cream ${FOCUS} focus-visible:outline-leaf-deep`}
            >
              Browse the menu
            </Link>
          </div>
          <img
            src="/loyalty/gift.webp"
            alt="Paper artwork of a green gift box with a gold ribbon, overflowing with fresh vegetables, fruit and juice"
            width={851}
            height={1000}
            loading="lazy"
            decoding="async"
            className="mx-auto w-full min-w-0 max-w-md drop-shadow-[0_24px_30px_rgba(107,74,43,0.28)] lg:max-w-xl"
          />
        </div>
      </section>

      <section className="texture-paper -mb-16 pb-28 pt-16 lg:pt-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 lg:px-8">
          <Heading>Questions about your points</Heading>
          <Accordion
            type="single"
            collapsible
            defaultValue="q0"
            className="min-w-0 border-t border-citrus"
          >
            {QUESTIONS.map((qa, i) => (
              <AccordionItem key={qa.q} value={`q${i}`} className="border-citrus/70">
                <AccordionTrigger className="py-5 text-left font-sans text-lg font-semibold text-leaf-deep">
                  {qa.q}
                </AccordionTrigger>
                <AccordionContent className="max-w-xl pb-6 text-base leading-relaxed">
                  {qa.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </>
  );
}

/** Gold line and diamond, as on the season's greetings graphic. */
function Ornament({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex items-center gap-4 ${className}`}>
      <i className="h-px w-20 bg-linear-to-r from-transparent to-citrus" />
      <b className="h-3 w-3 rotate-45 bg-citrus" />
      <i className="h-px w-20 bg-linear-to-l from-transparent to-citrus" />
    </div>
  );
}

function Heading({ children }: { children: string }) {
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

/** The loyalty card with its details left blank. Balances live on the account page for now. */
function PointsCard() {
  return (
    <div className="gold-frame relative mx-auto w-full min-w-0 max-w-md rounded-3xl bg-linear-to-br from-card via-cream to-secondary p-7 text-charcoal-green shadow-[0_30px_60px_-20px_rgba(6,26,14,0.7)] sm:p-9">
      <div className="text-display text-4xl text-leaf-deep">Green Points</div>
      <dl className="mt-5 text-lg">
        {[
          ["Name", "– – – – – –"],
          ["Points so far", "– – –"],
          ["Orders", "– –"],
        ].map(([label, blank]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-3">
            <dt>{label}</dt>
            <dd className="text-2xl text-leaf-deep/60">
              <span aria-hidden>{blank}</span>
              <span className="sr-only">Shown on your account page</span>
            </dd>
          </div>
        ))}
      </dl>
      <Link
        to="/account"
        className={`gold-ink mt-5 inline-block text-xl font-bold ${FOCUS} focus-visible:outline-leaf-deep`}
      >
        Sign in to see your points
      </Link>
    </div>
  );
}

function Calculator() {
  const [food, setFood] = useState(5);
  const [drink, setDrink] = useState(6);
  const points = pointsFor(food, drink);
  return (
    <section className="relative isolate overflow-hidden bg-leaf-deep text-cream">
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
            Work out your order
          </h2>
          <div className="mt-7 max-w-md space-y-4">
            <Stepper label="Salads and meals" value={food} onChange={setFood} />
            <Stepper label="Juices and shots" value={drink} onChange={setDrink} />
          </div>
        </div>
        <div className="min-w-0" aria-live="polite">
          <div className="foil-text -mx-2 -mb-3 -mt-6 lg:-mb-6 text-display text-8xl leading-none lg:text-[11rem]">
            {fmtPoints(points)}
          </div>
          <p className="mt-3 text-lg">
            points for this order. Place it four times and you'd have {fmtPoints(points * 4)}.
          </p>
        </div>
      </div>
    </section>
  );
}

function Stepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  const button = `inline-flex h-11 w-11 items-center justify-center rounded-full bg-cream text-leaf-deep hover:bg-citrus active:scale-95 disabled:opacity-40 ${FOCUS} focus-visible:outline-cream`;
  return (
    <div className="flex items-center justify-between gap-4 border-b border-cream/25 pb-4">
      <span className="text-lg">{label}</span>
      <div className="flex items-center gap-2">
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
