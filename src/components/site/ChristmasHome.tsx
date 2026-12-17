import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Gift, Sparkles, UtensilsCrossed } from "lucide-react";
import { HOLIDAY, HOLIDAY_HOME_UNTIL } from "@/lib/holiday-assets";
import { ttParts } from "@/lib/fulfillment";
import { christmasCutoffLabel, christmasDayLabel, openChristmasLunches } from "@/lib/christmas-lunch";
import { CHRISTMAS_LUNCH_PRICE } from "@/lib/menu-data";
import { Wreath } from "./Garland";

/** True until the end of 23 December in Trinidad time. Server render assumes true, like the promo strip. */
export function useHolidayHome() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const p = ttParts();
    const today = `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
    setOn(today <= HOLIDAY_HOME_UNTIL);
  }, []);
  return on;
}

/** One main button: tonight's Christmas Lunch while it is open, then the treats. A quiet text link covers the other. */
function ChristmasButtons({ light = false }: { light?: boolean }) {
  const lunchOpen = openChristmasLunches().length > 0;
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-3 ${light ? "justify-center" : ""}`}>
      <Link
        to="/christmas"
        hash={lunchOpen ? "lunches" : "treats"}
        className="btn-glow inline-flex h-12 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] px-7 text-sm font-bold text-white"
      >
        {lunchOpen ? <UtensilsCrossed className="h-4 w-4" /> : <Gift className="h-4 w-4" />}
        {lunchOpen ? "Order Christmas Lunch" : "Order Christmas treats"}
      </Link>
      {lunchOpen && (
        <Link
          to="/christmas"
          hash="treats"
          className={`inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 ${light ? "text-leaf-deep" : "text-white"}`}
        >
          See rum cake, pastelles and treats
        </Link>
      )}
    </div>
  );
}

/** The hero video plays at 60% speed, slow and calm. */
const HERO_SPEED = 0.6;
/** Seconds before the end that the video eases out to the photo behind it. */
const LOOP_FADE_S = 0.9;

/**
 * Christmas hero: a slow looping video of the treats behind the text.
 * People who ask for less motion get the still promo photo instead.
 */
export function ChristmasHero() {
  const lunch = openChristmasLunches()[0];
  const video = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(!HOLIDAY.video);
  const [fade, setFade] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !HOLIDAY.video) { setStill(true); return; }
    const v = video.current;
    if (!v) return;
    // Slowed down, and eased into the poster photo for a moment at each loop so it never jumps.
    const slow = () => { v.playbackRate = HERO_SPEED; };
    const tick = () => setFade(v.duration > 0 && v.duration - v.currentTime < LOOP_FADE_S);
    slow();
    v.addEventListener("loadedmetadata", slow);
    v.addEventListener("play", slow);
    v.addEventListener("timeupdate", tick);
    return () => { v.removeEventListener("loadedmetadata", slow); v.removeEventListener("play", slow); v.removeEventListener("timeupdate", tick); };
  }, [still]);

  return (
    <section id="christmas-hero" className="relative isolate overflow-hidden bg-leaf-deep">
      {still ? (
        <img src={HOLIDAY.promo} alt="" aria-hidden="true" fetchPriority="high" decoding="async" className="hero-drift absolute inset-0 -z-10 h-full w-full object-cover" />
      ) : (
        <>
        <img src={HOLIDAY.promo} alt="" aria-hidden="true" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <video
          ref={video}
          className={`absolute inset-0 -z-10 h-full w-full object-cover transition-opacity duration-700 ease-in-out ${fade ? "opacity-0" : "opacity-100"}`}
          src={HOLIDAY.video}
          poster={HOLIDAY.promo}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
        </>
      )}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(18,61,34,0.92)_0%,rgba(31,90,53,0.72)_45%,rgba(31,90,53,0.15)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-[linear-gradient(180deg,transparent,rgba(18,61,34,0.45))]" />

      <div className="mx-auto max-w-7xl px-4 pb-24 pt-24 text-white lg:px-8 lg:pb-32 lg:pt-36">
        <div className="hero-in max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F2C94C] bg-cream px-4 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-leaf-deep shadow-[0_12px_30px_rgba(0,0,0,0.18)]">
            <Sparkles className="h-3.5 w-3.5 text-[#8A6508]" />{" "}
            {lunch ? `Christmas Lunch orders close ${christmasCutoffLabel(lunch.date!)}` : "Christmas treats: order by Tue 22 Dec"}
          </div>
          <p className="mt-6 font-script text-4xl text-[#F2C94C] drop-shadow-[0_2px_10px_rgba(0,0,0,0.25)] lg:text-5xl">Cathy's Clean Green Classics</p>
          <h1 className="mt-2 text-display text-[2.6rem] leading-[1.02] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.25)] lg:text-7xl">
            A taste of Christmas, <span className="italic text-[#F2C94C]">made with love.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white lg:text-lg">
            {lunch && <span className="block">Christmas Lunch, ${CHRISTMAS_LUNCH_PRICE} a plate. Pickup {christmasDayLabel(lunch.date!)} in Trincity.</span>}
            <span className="block">Black rum cake, pastelles, sorrel and sauces: order by Tuesday 22 December.</span>
          </p>
          <div className="mt-8"><ChristmasButtons /></div>
        </div>
      </div>
    </section>
  );
}

/** The one-line strip under the hero, in place of the usual cutoff times. */
export function ChristmasDatesStrip() {
  return (
    <div className="border-b border-[#C9A23A]/40 bg-leaf-deep text-cream">
      <p className="mx-auto max-w-7xl px-4 py-3 text-center text-sm font-medium lg:px-8">
        <span className="text-[#F2C94C]">Christmas Lunch</span> Friday 18 December
        <span className="mx-2 text-cream/50">·</span>
        <span className="text-[#F2C94C]">Christmas treats</span> order by 22 December
        <span className="mx-2 text-cream/50">·</span>
        Salads and meals back Monday 4 January.
      </p>
    </div>
  );
}

/** Wide banner for the treats, in place of the featured meal. */
export function ChristmasTreatsBanner() {
  return (
    <Link
      to="/christmas"
      hash="treats"
      className="reveal group relative block overflow-hidden rounded-[28px] bg-[#1F5A35] shadow-[0_24px_50px_-20px_rgba(31,90,53,0.55)]"
    >
      <img
        src={HOLIDAY.banner}
        alt="Cathy's Christmas treats: black rum cake, pastelles, Christmas juice, chow chow and pepper sauce"
        loading="lazy"
        decoding="async"
        className="aspect-[4/3] w-full object-cover object-right transition duration-700 group-hover:scale-[1.03] sm:aspect-[21/9]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(18,61,34,0.92)_0%,rgba(18,61,34,0.6)_45%,transparent_75%)]" />
      <div className="absolute inset-y-0 left-0 flex max-w-md flex-col justify-center p-6 text-white sm:p-10">
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-[#F2C94C]">Order by Tuesday 22 December</div>
        <h2 className="mt-2 text-display text-4xl leading-tight lg:text-6xl">Christmas Treats</h2>
        <p className="mt-3 text-sm leading-relaxed text-cream sm:text-base">
          Black rum cake, pastelles, Christmas juice, chow chow and pepper. Pickup in Trincity.
        </p>
        <span className="mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] px-6 text-sm font-bold text-white">
          <Gift className="h-4 w-4" /> See the treats
        </span>
      </div>
    </Link>
  );
}

/** Season's greetings and a thank you to customers. */
export function SeasonsGreetings() {
  return (
    <div className="reveal relative mx-auto max-w-3xl overflow-hidden rounded-[32px] border-2 border-[#C9A23A]/60 bg-[linear-gradient(180deg,#FFFDF6_0%,#FFF3D6_100%)] px-6 py-10 text-center shadow-[0_20px_50px_-20px_rgba(31,90,53,0.35)] lg:px-12 lg:py-12">
      <Wreath className="mx-auto -mt-2 w-28 sm:w-32" />
      <p className="mt-2 font-script text-3xl text-coral lg:text-4xl">Cathy's Clean Green Classics</p>
      <h2 className="mt-1 text-display text-5xl leading-[1.02] text-leaf-deep lg:text-6xl">Season's Greetings</h2>
      <p className="mt-2 text-display text-3xl italic text-[#B8860B] lg:text-4xl">Thank you</p>
      <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-brown lg:text-base">
        To everyone who ordered a salad, a meal or a juice from us this year: thank you for your tremendous support. From Cathy's kitchen to your table, have a blessed Christmas and a happy New Year.
      </p>
      <div className="mt-7"><ChristmasButtons light /></div>
    </div>
  );
}
