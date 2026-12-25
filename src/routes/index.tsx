import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { activeMeals } from "@/lib/menu-rotation";
import { HomeMenuSlideshow } from "@/components/site/HomeMenuSlideshow";
import { ArrowRight, CalendarDays, Check, Clock, HeartHandshake, Info, Salad, ShieldCheck, Star, Truck } from "lucide-react";
import { FeaturedThisWeek } from "@/components/site/FeaturedThisWeek";
import hero from "@/assets/hero-salad.webp";
import heroSmall from "@/assets/hero-salad-800.webp";
import { SALADS, JUICES } from "@/lib/menu-data";
import { waLink } from "@/lib/whatsapp";
import { Section } from "@/components/site/Section";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { StickyNote } from "@/components/site/StickyNote";
import { Reviews } from "@/components/site/Reviews";
import { OrderCloseBanner } from "@/components/site/OrderCloseBanner";
import { CurvedSection } from "@/components/site/CurvedEdge";
import { Wreath } from "@/components/site/Garland";
import { Baubles } from "@/components/site/HolidayDecor";

const TITLE = "Fresh Salads, Meals & Cold-Pressed Juices in Trinidad | Cathy's Clean Green Classics";
const DESC = "Order made-to-order salads, hearty homestyle meals and diabetic-friendly cold-pressed juices. Fresh from Trinidad and Tobago, with delivery and pickup.";
const URL = "https://cathyscleangreenclassics.com/";

export const Route = createFileRoute("/")({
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
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: Home,
});

function Home() {
  const [meals, setMeals] = useState(() => activeMeals());
  useEffect(() => { setMeals(activeMeals()); const timer = setInterval(() => setMeals(activeMeals()), 30000); return () => clearInterval(timer); }, []);
  return (
    <>
      <Link to="/loyalty" className="block bg-citrus px-4 pb-4 pt-[calc(var(--nav-room)+0.75rem)] text-center text-base font-semibold text-charcoal-green underline-offset-4 hover:underline focus-visible:underline">
        Big news: use your Green Points from the final weekend of March 2027
      </Link>
      <OrderCloseBanner />

      <section className="relative isolate overflow-hidden">
        <Baubles className="absolute right-[12%] top-14 hidden lg:flex" />
        <img src={hero} srcSet={`${heroSmall} 800w, ${hero} 1600w`} sizes="100vw" alt="Fresh grilled chicken salad bowl on a wooden counter" width={1600} height={835} fetchPriority="high" decoding="async" className="hero-drift absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(18,61,34,0.9)_0%,rgba(31,90,53,0.66)_45%,rgba(31,90,53,0.12)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-[linear-gradient(180deg,transparent,rgba(18,61,34,0.35))]" />
        <div className="absolute left-[8%] top-[12%] -z-10 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(246,233,107,0.4)_0%,rgba(169,217,90,0.14)_58%,transparent_76%)] blur-2xl" />

        <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-[calc(var(--edge)+4rem)] pt-16 text-white lg:grid-cols-[1.15fr_0.85fr] lg:pb-[calc(var(--edge)+6rem)] lg:pt-24 lg:px-8">
          <div className="hero-in max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-leaf-deep shadow-[0_12px_30px_rgba(0,0,0,0.18)]">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6FAF6B] opacity-75 motion-reduce:hidden" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#2F8C57]" /></span>
              MON, WED &amp; FRI ORDERS CLOSE AT 8 AM · DELIVERY 11 AM – ABOUT 2 PM
            </div>
            <p className="mt-6 text-lg font-semibold tracking-wide text-[#D9F99D] drop-shadow-[0_2px_10px_rgba(0,0,0,0.25)] lg:text-xl">
              Cathy's Clean Green Classics
            </p>
            <h1 className="mt-2 text-display text-[2.6rem] leading-[1.02] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.25)] lg:text-7xl">
              Make a healthy start <span className="italic text-[#D9F99D]">to your day.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white lg:text-lg">
              Hearty salads and meals with diabetic-friendly cold-pressed juices, properly made, packed with care, and ready for your next order.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/salads" className="btn-glow btn-glow-warm inline-flex h-12 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#E76F51,#D84A2B)] px-8 text-sm font-semibold text-white">
                Start Your Order <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/contact" className="btn-glow btn-glow-light inline-flex h-12 items-center rounded-full border border-white bg-white px-7 text-sm font-semibold text-leaf-deep">
                Catering Request
              </Link>
              <WhatsAppButton className="btn-glow" href={waLink("Hi! I'd like to ask about today's menu.")}>WhatsApp</WhatsAppButton>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white">
              {["Made fresh to order", "Diabetic-friendly juices*", "Delivery & pickup"].map((t) => (
                <li key={t} className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-[#D9F99D]" /> {t}</li>
              ))}
            </ul>
          </div>
          <div className="flex items-end justify-center lg:justify-end">
            <StickyNote className="rotate-[4deg] self-end">
              <span className="text-[16px] font-semibold">Sign in once. Order easier every time after.</span>
            </StickyNote>
          </div>
        </div>
      </section>

      <CurvedSection curve="swags" className="bg-leaf-deep pb-(--edge) text-cream">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 pb-6 pt-10 text-center text-sm font-medium lg:px-8">
          <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-citrus" /> Cutoff 8 AM on Mon, Wed &amp; Fri. Same-day orders open until 8 AM.</span>
          <span className="hidden h-1 w-1 rounded-full bg-cream/40 sm:inline-block" />
          <span className="inline-flex items-center gap-2"><Truck className="h-4 w-4 text-citrus" /> Delivery 11 AM – about 2 PM. Pickup: Trincity 2–5 PM · St. Clair 11 AM–1 PM.</span>
        </div>
      </CurvedSection>

      <CurvedSection curve="valley" garland={false} aria-label="How ordering works" className="bg-white pb-(--edge)">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-5 px-4 py-6 lg:grid-cols-4 lg:px-8">
          {[
            { icon: Salad, title: "Pick your bowls", text: "Salads, meals & cold-pressed juices" },
            { icon: CalendarDays, title: "Choose your day", text: "Mon, Wed or Fri, up to 6 months ahead" },
            { icon: Truck, title: "Delivery or pickup", text: "St. James to Arouca, or collect" },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3F9EC] text-leaf-deep"><Icon className="h-5 w-5" /></span>
              <span><span className="block text-sm font-semibold text-[#123d22]">{title}</span><span className="block text-xs leading-snug text-brown">{text}</span></span>
            </div>
          ))}
          <a href="#about-this-website" className="group flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-leaf-deep text-white"><Info className="h-5 w-5" /></span>
            <span><span className="block text-sm font-semibold text-leaf-deep underline-offset-2 group-hover:underline">About this site</span><span className="block text-xs leading-snug text-brown">What we do &amp; how we use your data</span></span>
          </a>
        </div>
      </CurvedSection>

      <CurvedSection curve="rise" className="texture-paper pb-(--edge)">
      <Section className="pt-14 lg:pt-16">
        <FeaturedThisWeek meals={meals} />
      </Section>

      <Section className="py-12 lg:py-16">
        <div className="reveal relative mx-auto max-w-3xl overflow-hidden rounded-3xl border-2 border-leaf-deep/25 bg-white px-6 py-8 text-center shadow-[0_20px_50px_-20px_rgba(31,90,53,0.35)] lg:px-12 lg:py-10">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#1F5A35,#6FAF6B,#A7D948)]" />
          <div className="inline-flex items-center gap-2 rounded-full bg-leaf-deep px-4 py-1.5 text-xs font-bold uppercase tracking-[0.22em] text-white shadow-md">
            <HeartHandshake className="h-4 w-4" /> Catering to shut-ins
          </div>
          <h2 className="mt-4 text-display text-3xl text-[#123d22] lg:text-4xl">Meal prep &amp; delivery for those at home</h2>
          <p className="mt-3 text-sm leading-relaxed text-foreground lg:text-base">
            We cater to shut-ins, the elderly and health-challenged with a steady meal-prep and delivery service so a proper, homestyle plate is never far away.
          </p>
          <Link to="/contact" className="btn-glow mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-leaf-deep px-6 text-sm font-semibold text-white">
            Ask about a meal plan <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Section>
      </CurvedSection>

      <CurvedSection curve="sweep" className="texture-leaf pb-(--edge)">
      <Section className="py-14 lg:py-16">
        <div className="reveal mb-10 text-center">
          <Wreath className="mx-auto mb-4 w-24 lg:w-28" />
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-leaf-deep">On the menu</div>
          <h2 className="mt-2 text-display text-3xl text-leaf-deep lg:text-4xl">Clean Green Classics</h2>
          <p className="mx-auto mt-3 max-w-xl text-brown">Real food, beautifully made.</p>
        </div>
        <div className="mx-auto flex max-w-4xl flex-col gap-5">
          <HomeMenuSlideshow title="Custom Salads" to="/salads" items={SALADS} />
          <HomeMenuSlideshow title="Healthy Meals" to="/meals" items={meals} />
          <HomeMenuSlideshow title="Diabetic-Friendly Juices" to="/juices" items={JUICES} />
        </div>
      </Section>
      </CurvedSection>

      <CurvedSection curve="drape" className="texture-paper pb-(--edge)">
      <Section className="py-14 lg:py-16">
        <div className="reveal mb-8 text-center">
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-leaf-deep">Loved by regulars</div>
          <h2 className="mt-2 text-display text-3xl text-leaf-deep lg:text-4xl">What our community is saying</h2>
          <a href="#leave-a-review" className="btn-glow mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-citrus px-6 text-sm font-semibold text-leaf-deep shadow-md">
            <Star className="h-4 w-4 fill-current" /> Leave a review
          </a>
        </div>
        <Reviews />
      </Section>
      </CurvedSection>

      <CurvedSection curve="valley" flip className="bg-background pb-(--edge)">
      <Section className="py-14 lg:py-16">
        <div id="about-this-website" className="mx-auto scroll-mt-28 max-w-4xl rounded-3xl border border-leaf-deep/15 bg-white px-6 py-8 shadow-[0_20px_50px_-28px_rgba(31,90,53,0.35)] lg:px-10 lg:py-10">
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-leaf-deep">About this website</div>
          <h2 className="mt-2 text-display text-3xl text-[#123d22] lg:text-4xl">What Cathy's Clean Green Classics does</h2>
          <p className="mt-4 text-sm leading-relaxed text-foreground lg:text-base">
            Cathy's Clean Green Classics is the online ordering website for our healthy food kitchen in Trinidad and Tobago. On this site you can:
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground lg:text-base">
            {[
              "Browse our weekly menu of made-to-order salads, healthy meals and diabetic-friendly cold-pressed juices.",
              "Place an order for delivery or pickup on Mondays, Wednesdays and Fridays, or book a date up to six months ahead.",
              "Request catering, meal plans for people at home, or ask us a question on WhatsApp.",
              "Optionally create an account to save your details, see your order history and order faster next time.",
            ].map((t) => (
              <li key={t} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-leaf-deep" /> <span>{t}</span></li>
            ))}
          </ul>
          <div className="mt-6 rounded-2xl bg-[#F3F9EC] px-5 py-5">
            <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[#123d22]"><ShieldCheck className="h-5 w-5 text-leaf-deep" /> Signing in is optional, including with Google</h3>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              You can view the full menu and check out as a guest without an account. If you choose "Continue with Google", Google shares only your name, email address, profile picture and account ID with us. We use them only to create your account and sign you in, show your name and email on your account and pre-fill your order details, and contact you about orders you place. We never sell this data or use it for advertising.
            </p>
            <p className="mt-3 text-sm font-medium">
              <Link to="/privacy" className="text-leaf-deep underline underline-offset-2">Privacy Policy</Link>
              <span className="mx-2 text-brown">·</span>
              <Link to="/terms" className="text-leaf-deep underline underline-offset-2">Terms &amp; Conditions</Link>
            </p>
          </div>
        </div>
      </Section>
      </CurvedSection>
    </>
  );
}
