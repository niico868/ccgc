import { createFileRoute } from "@tanstack/react-router";
import { Wreath } from "@/components/site/Garland";
import { LightString } from "@/components/site/HolidayDecor";
import { Section } from "@/components/site/Section";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQ_ITEMS as QA } from "@/lib/faq-data";

const TITLE = "FAQ: Ordering, Delivery & Pickup | Cathy's Clean Green Classics";
const DESC = "Answers on cutoffs, delivery 11 AM to about 2 PM, pickup at Trincity or St. Clair, batch pricing, protein choices and how to confirm your order online.";
const URL = "https://cathyscleangreenclassics.com/faq";

export const Route = createFileRoute("/faq")({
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
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: QA.map((qa) => ({
          "@type": "Question",
          name: qa.q,
          acceptedAnswer: { "@type": "Answer", text: qa.a },
        })),
      }),
    }],
  }),
  component: FAQ,
});

function FAQ() {
  return (
    <>
      <Section className="relative pt-14 lg:pt-20 pb-6">
        <Wreath className="absolute right-4 top-6 hidden w-32 md:block lg:right-8 lg:w-40" />
        <div className="text-xs font-semibold uppercase tracking-[0.22em] text-leaf">FAQ</div>
        <h1 className="mt-2 text-display text-4xl font-bold lg:text-5xl">Good questions, clear answers.</h1>
      </Section>
      <Section className="pb-20">
        <Accordion type="single" collapsible className="relative mx-auto max-w-2xl overflow-hidden rounded-2xl border border-border bg-card px-6 pt-8">
          <LightString className="absolute inset-x-0 top-0 z-[5]" />
          {QA.map((qa, i) => (
            <AccordionItem key={i} value={`q${i}`}>
              <AccordionTrigger className="text-left text-base font-semibold">{qa.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-brown">{qa.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>
    </>
  );
}
