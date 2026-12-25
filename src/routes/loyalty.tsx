import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Garland } from "@/components/site/Garland";
import { LightString } from "@/components/site/HolidayDecor";
import { Section } from "@/components/site/Section";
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

const STORY = [
  { who: "IT", did: "worked out how to count the points." },
  { who: "Marketing", did: "had it explained to them. Twice." },
  { who: "Management", did: "had it explained by marketing." },
  { who: "The owner", did: "heard it last, and said yes." },
];

const EARN = [
  {
    image: "/images/grilled-salad-bowl-640.webp",
    alt: "Grilled salad bowl",
    points: POINTS_PER_FOOD_BATCH,
    every: "for every 5 salads or meals",
    note: "Mix them any way you like. Ten in one order earns 20.",
  },
  {
    image: "/images/watermelon-cold-press-640.webp",
    alt: "Watermelon cold-pressed juice",
    points: POINTS_PER_DRINK_BATCH,
    every: "for every 6 juices or shots",
    note: "Any flavours count. Twelve in one order earns 11.",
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
            <div aria-hidden className="mt-6 flex items-center justify-center gap-4">
              <i className="h-px w-24 bg-linear-to-r from-transparent to-citrus" />
              <b className="h-3 w-3 rotate-45 bg-citrus" />
              <i className="h-px w-24 bg-linear-to-l from-transparent to-citrus" />
            </div>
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

      <Section className="py-14 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="min-w-0">
            <h2 className="text-display text-4xl leading-tight text-leaf-deep lg:text-5xl">
              We finally got it figured out
            </h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed">
              You've been earning points for a while. In 2027 you get to redeem them. Getting
              everyone here to agree on how took some explaining.
            </p>
          </div>
          <ol className="min-w-0 divide-y divide-leaf-deep/20 border-y border-leaf-deep/20">
            {STORY.map((s) => (
              <li
                key={s.who}
                className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 py-4 sm:grid-cols-[10rem_minmax(0,1fr)]"
              >
                <span className="text-display text-xl text-leaf-deep sm:text-2xl">{s.who}</span>
                <span className="text-base sm:text-lg">{s.did}</span>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section className="scroll-mt-28 pb-16 lg:pb-24">
        <h2
          id="how-points-work"
          className="scroll-mt-32 text-display text-4xl text-leaf-deep lg:text-5xl"
        >
          How points add up
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {EARN.map((e) => (
            <div
              key={e.every}
              className="relative grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center overflow-hidden rounded-3xl border border-border bg-card shadow-card"
            >
              <LightString className="absolute inset-x-0 top-0 z-[5]" />
              <img
                src={e.image}
                alt={e.alt}
                loading="lazy"
                decoding="async"
                className="h-full min-h-56 w-full object-cover"
              />
              <div className="min-w-0 px-5 pb-6 pt-10 sm:px-7">
                <div className="text-display text-6xl leading-none text-leaf-deep lg:text-7xl">
                  {fmtPoints(e.points)}
                </div>
                <p className="mt-2 text-base font-semibold text-leaf-deep">points {e.every}</p>
                <p className="mt-2 text-base text-brown">{e.note}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-2xl text-base text-brown">
          Points are counted on full sets in each order, so 7 salads earn the same as 5. Cancelled
          orders don't earn points, and points have no cash value.
        </p>
      </Section>

      <Calculator />

      <Section className="py-16 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="text-display text-4xl leading-tight text-leaf-deep lg:text-5xl">
            What can you get for them?
          </h2>
          <p className="mt-5 text-lg leading-relaxed">
            We're finishing the rewards list now, and it will be posted right here. Until then, sign
            in before you order so your points land on your account.
          </p>
          <Link
            to="/salads"
            className={`btn-glow mt-7 inline-flex h-12 items-center rounded-full bg-leaf-deep px-8 text-base font-semibold text-cream ${FOCUS} focus-visible:outline-leaf-deep`}
          >
            Browse the menu
          </Link>
        </div>
      </Section>
    </>
  );
}

/** The loyalty card with its details left blank. Balances live on the account page for now. */
function PointsCard() {
  return (
    <div className="relative mx-auto w-full min-w-0 max-w-md">
      <div className="rounded-3xl bg-cream p-6 text-charcoal-green shadow-soft sm:p-8">
        <div className="text-display text-3xl text-leaf-deep">Green Points</div>
        <dl className="mt-5 space-y-4 text-base">
          {["Name", "Points so far", "Orders"].map((label) => (
            <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3">
              <dt className="text-brown">{label}</dt>
              <dd className="h-9 rounded-lg border border-dashed border-leaf-deep/40 bg-secondary shadow-inner">
                <span className="sr-only">Shown on your account page</span>
              </dd>
            </div>
          ))}
        </dl>
        <Link
          to="/account"
          className={`mt-6 inline-block text-base font-semibold text-leaf-deep underline underline-offset-4 ${FOCUS} focus-visible:outline-leaf-deep`}
        >
          Sign in to see your points
        </Link>
      </div>
    </div>
  );
}

function Calculator() {
  const [food, setFood] = useState(5);
  const [drink, setDrink] = useState(6);
  const points = pointsFor(food, drink);
  return (
    <section className="bg-leaf-deep text-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 lg:grid-cols-2 lg:px-8 lg:py-20">
        <div className="min-w-0">
          <h2 className="text-display text-4xl leading-tight lg:text-5xl">Work out your order</h2>
          <div className="mt-7 max-w-md space-y-4">
            <Stepper label="Salads and meals" value={food} onChange={setFood} />
            <Stepper label="Juices and shots" value={drink} onChange={setDrink} />
          </div>
        </div>
        <div className="min-w-0" aria-live="polite">
          <div className="text-display text-8xl leading-none text-citrus lg:text-[10rem]">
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
