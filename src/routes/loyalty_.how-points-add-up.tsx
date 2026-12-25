import { createFileRoute, Link } from "@tanstack/react-router";
import { CurvedSection } from "@/components/site/CurvedEdge";
import { Calculator, FOCUS, Heading, Ornament } from "@/components/site/loyalty/parts";
import { fmtPoints, pointsFor, pointsValue, REDEEM_FROM } from "@/lib/loyalty";

const TITLE = "How Green Points Add Up | Cathy's Clean Green Classics";
const DESC =
  "Five salads bring you ten points, and each point is $1 off. See the exact maths and what your year could give back.";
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

const YEARS = [
  { who: "The one who preps every other week", order: "5 salads", food: 5, times: 25 },
  { who: "The weekly regular", order: "5 salads", food: 5, times: 50 },
  { who: "The office that eats together", order: "10 meals", food: 10, times: 50 },
];

const num = (n: number) => n.toLocaleString("en-TT");
const BUTTON = `btn-glow inline-flex h-12 items-center rounded-full px-8 text-base font-semibold ${FOCUS}`;

function HowPointsAddUp() {
  const basket = pointsFor(5, 6);
  const sums = [
    ["5 salads or meals", fmtPoints(pointsFor(5, 0))],
    ["6 juices or shots", `+ ${fmtPoints(pointsFor(0, 6))}`],
    ["Your basket", `= ${fmtPoints(basket)}`],
    ["That basket for 50 weeks", `× 50 = ${num(basket * 50)}`],
  ];
  return (
    <>
      <section className="relative isolate overflow-hidden bg-leaf-deep text-center text-cream">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[url(/holiday/green-satin.webp)] bg-cover bg-center"
        />
        <div className="hero-in mx-auto max-w-6xl px-4 pb-[calc(var(--edge)+3.5rem)] pt-[calc(var(--nav-room)+3rem)] lg:px-8">
          <h1>
            <span className="block text-balance text-display text-[3.2rem] leading-[1.05] sm:text-7xl lg:text-[5.5rem]">
              Five salads. <span className="foil-text inline-block">Ten points.</span>
            </span>
            <span className="mt-5 block text-balance font-script text-[2.6rem] leading-tight lg:text-6xl">
              That's the whole idea
            </span>
          </h1>
          <Ornament className="mt-6 justify-center" />
          <p className="mx-auto mt-6 max-w-lg text-balance text-lg leading-relaxed">
            Each point takes {pointsValue(1)} off your food, so those ten points are worth{" "}
            {pointsValue(10)}.
          </p>
        </div>
      </section>

      <CurvedSection curve="rise" className="texture-leaf pb-(--edge)">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-20 lg:px-8 lg:py-20">
          <div className="min-w-0">
            <Heading>The simple sum</Heading>
            <p className="mt-7 max-w-xl text-lg leading-relaxed">
              Points are counted in full sets, in each order. Order both and they add together.
            </p>
            <dl className="mt-8 divide-y divide-leaf-deep/25 border-y border-leaf-deep/25">
              {sums.map(([what, sum]) => (
                <div key={what} className="flex items-baseline justify-between gap-6 py-4">
                  <dt className="min-w-0 text-lg">{what}</dt>
                  <dd className="shrink-0 text-display text-3xl text-leaf-deep lg:text-4xl">
                    {sum}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="gold-frame relative min-w-0 rounded-3xl bg-card px-8 py-12 text-center shadow-soft">
            <p className="text-display text-8xl leading-none text-leaf-deep lg:text-9xl">
              {pointsValue(basket * 50)}
            </p>
            <p className="mx-auto mt-5 max-w-xs text-lg leading-relaxed">
              in a year, towards food you were already going to enjoy.
            </p>
          </div>
        </div>
      </CurvedSection>

      <CurvedSection curve="sweep" className="texture-paper pb-(--edge)">
        <div className="mx-auto max-w-5xl px-4 pt-14 lg:px-8 lg:pt-20">
          <Heading>What could your year look like?</Heading>
          <ul className="mt-4">
            {YEARS.map((y) => {
              const total = pointsFor(y.food, 0) * y.times;
              return (
                <li
                  key={y.who}
                  className="grid items-center gap-x-12 gap-y-2 border-b border-citrus py-8 last:border-0 md:grid-cols-[minmax(0,1fr)_auto] lg:py-10"
                >
                  <div className="min-w-0">
                    <h3 className="text-balance text-display text-3xl leading-tight text-leaf-deep lg:text-4xl">
                      {y.who}
                    </h3>
                    <p className="mt-3 text-lg">
                      {y.order}, {y.times} times a year, brings {num(total)} points.
                    </p>
                  </div>
                  <p className="text-leaf-deep md:text-right">
                    <span className="text-display text-7xl leading-none lg:text-8xl">
                      {pointsValue(total)}
                    </span>{" "}
                    <span className="text-lg font-semibold">back</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </CurvedSection>

      <Calculator yearly />

      <CurvedSection curve="drape" className="texture-gold pb-[calc(var(--edge)+4rem)]">
        <div className="mx-auto max-w-3xl px-4 pt-14 text-center lg:pt-20">
          <h2 className="text-balance text-display text-[2.6rem] leading-[1.05] text-leaf-deep lg:text-6xl">
            Your next order counts
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-lg leading-relaxed">
            Everything you earn now is yours to use from {REDEEM_FROM}. Take a little off your next
            salads, or save up for something complimentary.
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
              className={`${BUTTON} border border-leaf-deep bg-cream text-leaf-deep focus-visible:outline-leaf-deep`}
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
