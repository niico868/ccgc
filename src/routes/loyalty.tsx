import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { CurvedSection } from "@/components/site/CurvedEdge";
import { Leaderboard } from "@/components/site/loyalty/Leaderboard";
import { MissingOrder } from "@/components/site/loyalty/MissingOrder";
import { Calculator, FOCUS, Heading, Ornament } from "@/components/site/loyalty/parts";
import { OrdersCheck } from "@/components/site/loyalty/OrdersCheck";
import { SignIn } from "@/components/site/loyalty/SignIn";
import { useGreenPoints, type GreenPoints } from "@/components/site/loyalty/useGreenPoints";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  fmtPoints,
  POINTS_PER_DRINK_BATCH,
  POINTS_PER_FOOD_BATCH,
  REDEEM_FROM,
} from "@/lib/loyalty";

const TITLE = "Green Points: Rewards in 2027 | Cathy's Clean Green Classics";
const DESC =
  "Use your Green Points from the final weekend of March 2027. See how salads, meals and cold-pressed juices earn points, and work out what your order adds up to.";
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
        Sign in on this page and your card fills in with your total. For the points from each order,
        open{" "}
        <Link to="/account" className={LINK}>
          My Account
        </Link>
        .
      </>
    ),
  },
  {
    q: "What if I ordered without signing in?",
    a: (
      <>
        That's no problem at all, those points can still be yours. Sign in, then{" "}
        <a href="#missing-order" className={LINK}>
          send us the date and what you ordered
        </a>
        . Our team will check it and get back to you within 48 hours, with your points updated or a
        note asking you to look at the date again.
      </>
    ),
  },
  {
    q: "When can I use my points?",
    a: `We launch on ${REDEEM_FROM}. From then on, you can redeem your points. Everything you earn before that weekend counts.`,
  },
  {
    q: "Why did 7 salads earn the same as 5?",
    a: "Points are counted in sets of 5 salads or meals, so 5 brings you 10 points and the next 10 arrive when you reach 10. With 7 in your order you're already on your way: 3 more and you'd have 20. Juices and shots work the same way, in sets of 6.",
  },
  {
    q: "Can I swap points for cash?",
    a: "The short answer is no. Your points are there to treat you, and each one takes $1 off your food. Use a smaller amount for a discount on your next salads, or save up more for complimentary items, like a meal or a meal prep on us. We'll post the full list here before the launch.",
  },
];

function LoyaltyPage() {
  const { signedIn, me, reload } = useGreenPoints();
  return (
    <>
      {/* Same look as the season's greetings graphic: green satin, garland and gold foil lettering. */}
      <section className="relative isolate overflow-hidden bg-leaf-deep text-cream">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[url(/holiday/green-satin.webp)] bg-cover bg-center"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-[calc(var(--edge)+3.5rem)] pt-[calc(var(--nav-room)+1.5rem)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:px-8 lg:pt-[calc(var(--nav-room)+2.5rem)]">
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
              Start using your Green Points from {REDEEM_FROM}. They're already adding up with every
              order.
            </p>
            <Link
              to="/loyalty/how-points-add-up"
              className={`btn-glow btn-glow-warm mt-6 inline-flex h-12 items-center rounded-full bg-citrus px-8 text-base font-semibold text-charcoal-green ${FOCUS} focus-visible:outline-cream`}
            >
              See how points add up
            </Link>
          </div>
          <PointsCard signedIn={signedIn} me={me} />
        </div>
      </section>

      <CurvedSection curve="drape" className="texture-paper pb-(--edge)">
        <div className="py-14 lg:py-20">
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
                The launch is {REDEEM_FROM}. This page shows you how points work, how to add yours
                up and where to see your balance.
              </p>
            </div>
          </div>
        </div>
      </CurvedSection>

      <CurvedSection id="how-points-work" curve="sweep" className="texture-leaf pb-(--edge)">
        <div className="mx-auto max-w-7xl px-4 py-14 lg:px-8 lg:py-20">
          <Heading>How points add up</Heading>
          <div className="mt-10 grid gap-7 md:grid-cols-2 lg:gap-10">
            {EARN.map((e) => (
              <div
                key={e.every}
                className="card-lift relative min-w-0 overflow-hidden rounded-3xl border border-citrus/60 bg-white shadow-soft"
              >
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
      </CurvedSection>

      <Calculator>{me && me.points > 0 && <OrdersCheck me={me} />}</Calculator>

      <CurvedSection curve="rise" className="texture-gold overflow-hidden pb-(--edge)">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 md:grid-cols-2 lg:gap-16 lg:px-8 lg:py-20">
          <div className="min-w-0">
            <Heading>What can you get for them?</Heading>
            <p className="mt-7 max-w-lg text-lg leading-relaxed">
              Each point takes $1 off. Use them for discounts on your next salads, or complimentary
              items when you save up a little more. We'll post the full list right here before the
              launch.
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
      </CurvedSection>

      <CurvedSection curve="valley" className="bg-leaf-deep text-cream">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[url(/holiday/green-satin.webp)] bg-cover bg-center"
        />
        <div className="mx-auto max-w-7xl px-4 pt-14 lg:px-8 lg:pt-20">
          <h2 className="text-balance text-center text-display text-[2.6rem] leading-[1.05] lg:text-6xl">
            What our top three could look like
          </h2>
          <p className="mt-5 text-center text-lg">Example names and points.</p>
          <Leaderboard />
        </div>
      </CurvedSection>

      <CurvedSection id="missing-order" curve="sweep" flip className="texture-paper pb-(--edge)">
        <div className="mx-auto max-w-7xl px-4 py-14 lg:px-8 lg:py-20">
          <Heading>Missing an order?</Heading>
          <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-20">
            <MissingOrder signedIn={signedIn} claims={me?.claims ?? []} onSent={reload} />
            <aside className="gold-frame relative self-start rounded-3xl bg-card p-9 shadow-soft">
              <p className="text-display text-3xl leading-tight text-leaf-deep">
                We'll reply within 48 hours
              </p>
              <p className="mt-4 text-lg leading-relaxed">
                Our team looks up your order, then either updates your points or asks you to check
                the details again. The answer shows on this page.
              </p>
            </aside>
          </div>
        </div>
      </CurvedSection>

      <CurvedSection curve="rise" flip className="texture-leaf pb-[calc(var(--edge)+4rem)]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 pt-14 lg:pt-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 lg:px-8">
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
      </CurvedSection>
      {/* Runs the last section on behind the curve of the footer. */}
      <div aria-hidden className="-mb-[calc(var(--edge)+4rem)]" />
    </>
  );
}

/** The loyalty card. Its details stay as dashes until the customer signs in. */
function PointsCard({ signedIn, me }: { signedIn: boolean; me: GreenPoints | null }) {
  const rows: [string, string | null, string][] = [
    ["Name", me ? me.name || "You" : null, "– – – – – –"],
    ["Points so far", me && fmtPoints(me.points), "– – –"],
    ["Salads and meals ordered", me && String(me.food), "– –"],
  ];
  // Juices earn points too, so show them to anyone whose total includes some.
  if (me && me.drink > 0) rows.push(["Juices and shots ordered", String(me.drink), ""]);
  return (
    <div className="gold-frame relative mx-auto w-full min-w-0 max-w-md rounded-3xl bg-linear-to-br from-card via-cream to-secondary p-7 text-charcoal-green shadow-[0_30px_60px_-20px_rgba(6,26,14,0.7)] sm:p-9">
      <div className="text-display text-4xl text-leaf-deep">Green Points</div>
      <dl className="mt-5 text-lg">
        {rows.map(([label, value, blank]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="shrink-0">{label}</dt>
            <dd
              className={`min-w-0 break-words text-right text-2xl ${value ? "font-semibold text-leaf-deep" : "text-leaf-deep/60"}`}
            >
              {value ?? (
                <>
                  <span aria-hidden>{blank}</span>
                  <span className="sr-only">Shown when you sign in</span>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {signedIn ? (
        <a
          href="#missing-order"
          className={`gold-ink mt-5 inline-block text-xl font-bold ${FOCUS} focus-visible:outline-leaf-deep`}
        >
          Missing an order? Tell us
        </a>
      ) : (
        <div className="mt-5">
          <SignIn label="See your points" />
        </div>
      )}
    </div>
  );
}
