import { photoSrcSet } from "@/lib/utils";
import { dishPath } from "@/lib/menu-data";
import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LightString } from "./HolidayDecor";
import { FavoriteButton } from "./FavoriteButton";
import type { MenuItem } from "@/lib/menu-data";

export function HomeMenuSlideshow({ title, to, items }: { title: string; to: "/salads" | "/meals" | "/juices"; items: MenuItem[] }) {
  const [ref, api] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const update = useCallback(() => setSelected(api?.selectedScrollSnap() ?? 0), [api]);
  useEffect(() => { if (!api) return; api.reInit(); update(); api.on("select", update); return () => { api.off("select", update); }; }, [api, update, items]);
  useEffect(() => {
    if (!api || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => api.scrollNext(), 4000);
    return () => window.clearInterval(timer);
  }, [api, paused]);
  return <section aria-label={title} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onPointerDown={(e) => { if (e.pointerType === "touch") setPaused((p) => !p); }} className="reveal card-lift relative overflow-hidden rounded-2xl border border-border bg-card shadow-card">
    <LightString className="absolute inset-x-0 top-0 z-[5]" />
    <div className="flex items-center justify-between px-5 pt-8"><h3 className="text-display text-2xl text-leaf-deep">{title}</h3><Button variant="ghost" size="icon" aria-label={paused ? `Play ${title} slideshow` : `Pause ${title} slideshow`} onClick={() => setPaused((p) => !p)}>{paused ? "▶" : "Ⅱ"}</Button></div>
    <div ref={ref} className="overflow-hidden"><div className="flex">{items.map((item) => <div key={item.id} className="grid min-w-0 flex-[0_0_100%] sm:grid-cols-[40%_1fr]"><div className="img-zoom relative aspect-[16/10] w-full overflow-hidden sm:aspect-auto sm:h-full sm:min-h-56"><img src={item.image}
          srcSet={photoSrcSet(item.image)}
          sizes="(min-width: 640px) 40vw, 100vw" alt={item.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" /><FavoriteButton itemId={item.id} name={item.name} className="absolute right-3 top-3 z-10" /></div><div className="flex flex-col justify-center gap-3 p-5"><h4 className="text-display text-xl text-leaf-deep"><Link to={dishPath(item)} className="hover:underline">{item.name}</Link></h4><p className="text-sm text-foreground/80">{item.description}</p><Link to={to} className="group/link inline-flex items-center gap-2 text-sm font-semibold text-leaf-deep">Browse Menu <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" /></Link></div></div>)}</div></div>
    <div className="flex justify-center gap-1 py-2">{items.map((item, i) => <Button key={item.id} variant="ghost" size="icon" className="h-7 w-7" aria-label={`Show ${item.name}`} aria-pressed={selected === i} onClick={() => { setPaused(true); api?.scrollTo(i); }}><span className={`h-2 w-2 rounded-full ${selected === i ? "bg-primary" : "bg-muted-foreground/30"}`} /></Button>)}</div>
  </section>;
}