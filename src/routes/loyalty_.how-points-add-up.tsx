import { createFileRoute, Link } from "@tanstack/react-router";
import { CurvedSection } from "@/components/site/CurvedEdge";
import { Calculator, FOCUS, Heading, Ornament } from "@/components/site/loyalty/parts";
import { fmtPoints, pointsFor, REDEEM_FROM } from "@/lib/loyalty";

const TITLE = "How Green Points Add Up | Cathy's Clean Green Classics";
const DESC =
  "See what a year of salads, meals and cold-pressed juices could earn you in Green Points, with the exact maths.";
const URL = "https://cathyscleangreenclassics.com/loyalty/how-points-add-up";
const OG_IMAGE = "https://cathyscleangreenclassics.com/og/loyalty.jpg";

export const Route = createFileRoute("/loyalty_/how-points-add-up")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { property: "og:image", content: OG_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: HowPointsAddUp,
});

/** Not decided by the owner yet: dollars off for one point, used only in the section marked as an example. */
const EXAMPLE_POINT_VALUE = 1;
const SALAD_PRICE = 45;

const YEARS = [
  { who: "The one who preps every other week", order: "5 salads", food: 5, times: 25 },
  { who: "The weekly regular", order: "5 salads", food: 5, times: 50 },
  { who: "The office that eats together", order: "10 meals", food: 10, times: 50 },
];

const num = (n: number) => n.toLocaleString("en-TT");
const BUTTON = `btn-glow inline-flex h-12 items-center rounded-full px-8 text-base font-semibold ${FOCUS}`;

function HowPointsAddUp() {
  const basket = 5 * SALAD_PRICE;
  const back = pointsFor(5, 0) * EXAMPLE_POINT_VALUE;
  return (
    <>
      <section className="relative isolate overflow-hidden bg-leaf-deep text-center text-cream">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[url(/holiday/green-satin.webp)] bg-cover bg-center"
        />
        <div className="hero-in mx-auto max-w-5xl px-4 pb-[calc(var(--edge)+3.5rem)] pt-[calc(var(--nav-room)+3rem)] lg:px-8">
          <h1>
            <span className="foil-text -my-3 block text-balance font-script text-[4.4rem] leading-none sm:text-[7rem] lg:text-[8.5rem]">
              Your year with us
            </span>
            <span className="mt-4 block text-balance text-display text-[2.1rem] leading-[1.1] lg:text-5xl">
              What could your points look like?
            </span>
          </h1>
          <Ornament className="mt-7 justify-center" />
          <p className="mx-auto mt-6 max-w-lg text-lg leading-relaxed">
            Same good food, same routine, and something building up behind it.
          </p>
        </div>
      </section>

      <CurvedSection curve="rise" className="texture-paper pb-(--edge)">
        <ul className="mx-auto max-w-5xl px-4 py-12 lg:px-8 lg:py-16">
          {YEARS.map((y) => {
            const each = pointsFor(y.food, 0);
            return (
              <li
                key={y.who}
                className="grid items-center gap-x-12 gap-y-2 border-b border-citrus py-8 last:border-0 md:grid-cols-[minmax(0,1fr)_auto] lg:py-10"
              >
                <div className="min-w-0">
                  <h2 className="text-balance text-display text-3xl leading-tight text-leaf-deep lg:text-4xl">
                    {y.who}
                  </h2>
                  <p className="mt-3 text-lg">
                    {y.order}, {y.times} times a year. {each} points × {y.times} orders.
                  </p>
                </div>
                <p className="text-leaf-deep md:text-right">
                  <span className="text-display text-7xl leading-none lg:text-8xl">
                    {num(each * y.times)}
                  </span>{" "}
                  <span className="text-lg font-semibold">points</span>
                </p>
              </li>
            );
          })}
        </ul>
      </CurvedSection>

      <CurvedSection curve="sweep" className="texture-leaf pb-(--edge)">
        <div className="mx-auto max-w-7xl px-4 py-14 lg:px-8 lg:py-20">
          <Heading>The exact maths</Heading>
          <p className="mt-7 max-w-2xl text-lg leading-relaxed">
            Points are counted in full sets, in each order. Say your basket is 5 salads and 6
            juices.
          </p>
          <dl className="mt-8 max-w-3xl divide-y divide-leaf-deep/25 border-y border-leaf-deep/25">
            {[
              ["Every 5 salads or meals", fmtPoints(pointsFor(5, 0))],
              ["Every 6 juices or shots", `+ ${fmtPoints(pointsFor(0, 6))}`],
              ["That basket", `= ${fmtPoints(pointsFor(5, 6))}`],
              ["The same basket for 50 weeks", `× 50 = ${num(pointsFor(5, 6) * 50)}`],
            ].map(([what, sum]) => (
              <div key={what} className="flex items-baseline justify-between gap-6 py-4">
                <dt className="min-w-0 text-lg">{what}</dt>
                <dd className="shrink-0 text-display text-3xl text-leaf-deep lg:text-4xl">{sum}</dd>
              </div>
            ))}
          </dl>
        </div>
      </CurvedSection>

      <Calculator yearly />

      <CurvedSection curve="valley" className="texture-gold pb-(--edge)">
        <div className="mx-auto max-w-7xl px-4 py-14 lg:px-8 lg:py-20">
          <Heading>What that could give back</Heading>
          <p className="mt-7 max-w-2xl text-lg leading-relaxed">
            <b>This is an example only.</b> The real value of a point will be posted before we
            launch. Here we've pretended each point is worth ${EXAMPLE_POINT_VALUE} off.
          </p>
          <div className="mt-10 grid gap-8 md:grid-cols-2 lg:gap-16">
            <div className="min-w-0">
              <p className="text-display text-6xl leading-none text-leaf-deep lg:text-8xl">
                ${num(basket - back)}
              </p>
              <p className="mt-4 max-w-md text-lg leading-relaxed">
                is what a ${num(basket)} order of 5 salads works out to, once you use the ${back} it
                earned you.
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-display text-6xl leading-none text-leaf-deep lg:text-8xl">
                ${num(back * 50)}
              </p>
              <p className="mt-4 max-w-md text-lg leading-relaxed">
                back after 50 weeks of that order. That's about{" "}
                {Math.floor((back * 50) / SALAD_PRICE)} salads.
              </p>
            </div>
          </div>
        </div>
      </CurvedSection>

      <CurvedSection curve="drape" className="texture-paper pb-[calc(var(--edge)+4rem)]">
        <div className="mx-auto max-w-3xl px-4 pt-14 text-center lg:pt-20">
          <h2 className="text-balance text-display text-[2.6rem] leading-[1.05] text-leaf-deep lg:text-6xl">
            Your next order counts
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-lg leading-relaxed">
            Everything you earn now is yours to use from {REDEEM_FROM}.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/salads"
              className={`${BUTTON} bg-leaf-deep text-cream focus-visible:outline-leaf-deep`}
            >
              Browse the menu
            </Link>
            <Link
              to="/loyalty"
              className={`${BUTTON} bg-citrus text-charcoal-green focus-visible:outline-leaf-deep`}
            >
              See my points
            </Link>
          </div>
        </div>
      </CurvedSection>
      {/* Runs the last section on behind the curve of the footer. */}
      <div aria-hidden className="-mb-[calc(var(--edge)+4rem)]" />
    </>
  );
}
