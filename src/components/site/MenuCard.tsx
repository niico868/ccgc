import { photoSrcSet } from "@/lib/utils";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useBasket } from "@/lib/basket";
import type { MenuItem } from "@/lib/menu-data";
import { dishPath, fmt, PREMIUM_PROTEINS, PREMIUM_SURCHARGE, PROTEIN_COPY, SALAD_INGREDIENTS } from "@/lib/menu-data";
import { Minus, Plus, ShoppingBasket, ChevronDown, MessageCircle } from "lucide-react";
import { openChat } from "./ChatWidget";
import { PhotoCarousel } from "./PhotoCarousel";
import { validateOrderAvailability } from "@/lib/menu-rotation";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "./FavoriteButton";
import { RealPhotoTag } from "./RealPhotoTag";
import { basketChristmasDate, christmasDayLabel, christmasDayOpen, treatDays, treatsOpen } from "@/lib/christmas-lunch";

/** chatText adds an "Order in chat" button beside ORDER NOW (Christmas treats). */
export function MenuCard({ item, orderOnly = false, chatText }: { item: MenuItem; orderOnly?: boolean; chatText?: string }) {
  const { add, fulfillmentDate, lines } = useBasket();
  const navigate = useNavigate();
  const isXmas = item.category === "christmas";
  const isTreat = item.category === "treat";
  const [picks, setPicks] = useState<string[]>(() => item.choices?.map((c) => c.options[0]) ?? []);
  const [protein, setProtein] = useState(item.proteinOptions?.[0] ?? "");
  const [sizeIdx, setSizeIdx] = useState(0);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [exclOpen, setExclOpen] = useState(false);
  const [qty, setQty] = useState(1);

  const size = item.sizes?.[sizeIdx];
  const basePrice = size ? size.price : item.price;
  // Christmas lunches are one price whatever the protein.
  const seafood = !isXmas && !!protein && PREMIUM_PROTEINS.includes(protein);
  const seafoodAdd = seafood ? PREMIUM_SURCHARGE : 0;
  const unitPrice = basePrice + seafoodAdd;

  const toggleExcluded = (ing: string) =>
    setExcluded((p) => (p.includes(ing) ? p.filter((x) => x !== ing) : [...p, ing]));

  // Treat choices (filling, flavour, sauce) travel in the line's protein field so every order view shows them.
  const choiceText = item.choices?.map((c, i) => (c.label === "Choose" ? picks[i] : `${c.label}: ${picks[i]}`)).join(", ");

  const onAdd = () => {
    // A Christmas lunch carries its own date; treats go on a treat day (or the lunch day).
    const treatDate = () => {
      const lunch = basketChristmasDate(lines).date;
      if (lunch) return lunch;
      const days = treatDays();
      return days.some((d) => d.value === fulfillmentDate) ? fulfillmentDate : days[0]?.value ?? "";
    };
    const date = isXmas && item.date ? item.date : isTreat ? treatDate() : fulfillmentDate;
    const check = isXmas || isTreat ? [...lines, { itemId: item.id, category: item.category }] : [{ itemId: item.id, category: item.category }];
    try { validateOrderAvailability(check, date); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Please choose a date first."); return; }
    add({
      itemId: item.id,
      name: item.name,
      unitPrice,
      basePrice,
      seafoodAdd,
      quantity: qty,
      category: item.category,
      protein: (isTreat ? choiceText : isXmas && item.choices ? picks.join(" + ") : protein) || undefined,
      size: size?.label || item.fixedSize,
      seafood,
      preferences: excluded.length ? excluded.join(", ") : undefined,
    });
    toast.success(`${qty} × ${item.name} added`);
    setQty(1);
    // A Christmas lunch or treat goes straight to checkout.
    if (isXmas || isTreat) void navigate({ to: "/checkout" });
  };

  return (
    <article className={orderOnly ? "flex flex-col" : "reveal card-lift group flex h-full flex-col overflow-hidden rounded-[26px] border border-leaf-soft/25 bg-[linear-gradient(180deg,#FFFFFF_0%,#FFF8EA_100%)] shadow-[0_18px_35px_rgba(31,90,53,0.14)]"}>
      {!orderOnly && <>
      <div className="img-zoom relative aspect-[16/10] overflow-hidden bg-secondary">
        {item.images && item.images.length > 1 ? <PhotoCarousel images={item.images} name={item.name} /> : <Link to={dishPath(item)} aria-label={`See ${item.name}`} className="block h-full w-full"><img
          src={item.image}
          srcSet={photoSrcSet(item.image)}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover"
          style={item.category === "juice" ? { objectPosition: "center 70%" } : undefined}
        /></Link>}
        <FavoriteButton itemId={item.id} name={item.name} className="absolute right-3 top-3 z-10" />
        {item.realPhoto && <RealPhotoTag className="absolute bottom-3 left-3 z-10" />}
      </div>
      <div className="flex h-1 w-full bg-[linear-gradient(90deg,#F6E96B_0%,#A9D95A_55%,#2F7D32_100%)]" />
      </>}
      <div className={orderOnly ? "flex flex-col gap-3" : "flex flex-1 flex-col gap-3 p-5"}>
        {!orderOnly && <>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-display line-clamp-2 text-lg leading-tight text-leaf-deep [overflow-wrap:anywhere]" title={item.name}>
            <Link to={dishPath(item)} className="hover:underline hover:decoration-leaf-soft hover:underline-offset-4">{item.name}</Link>
          </h3>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <div className="text-sm font-bold tracking-wide text-leaf-deep">{fmt(unitPrice)}<span className="text-[10px] font-medium text-muted-foreground"> /ea</span></div>
            <div className="min-w-0 text-[10px] font-semibold uppercase tracking-wider text-leaf-soft">
              {item.category === "salad" && "Mix & match, 5 item food minimum for delivery"}
              {item.category === "meal" && "Mix & match, 5 item food minimum for delivery"}
              {item.category === "juice" && "Mix & match, 6 drink minimum for delivery"}
              {isXmas && item.date && christmasDayLabel(item.date)}
              {isTreat && "Until Wed 23 Dec · no minimum"}
            </div>
          </div>
          {seafood && (
            <div className="text-[10px] font-medium text-brown">Includes $5 premium protein addition per item.</div>
          )}
        </div>
        <p className="text-sm leading-relaxed text-foreground/80">{item.description}</p>
        {item.note && <p className="text-xs text-brown">{item.note}</p>}
        {item.benefits && (
          <div className="text-xs font-semibold uppercase tracking-wider text-leaf-soft">{item.benefits}</div>
        )}
        {item.tags && <DishTags tags={item.tags} />}
        </>}
        {orderOnly && (
          <div>
            <div className="text-2xl font-bold text-leaf-deep">{fmt(unitPrice)}<span className="text-sm font-medium text-muted-foreground"> each</span></div>
            {seafood && <div className="mt-0.5 text-xs font-medium text-brown">Includes $5 premium protein addition per item.</div>}
          </div>
        )}

        {item.sizes && (
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Size</div>
            <div className="flex flex-wrap gap-1.5">
              {item.sizes.map((s, i) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setSizeIdx(i)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-95 ${
                    sizeIdx === i ? "border-leaf-deep bg-leaf-deep text-cream" : "border-border bg-background hover:border-leaf-deep"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {item.choices?.map((c, ci) => (
          <div key={c.label}>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{c.label === "Choose" ? "Choose one" : `Choose ${c.label.toLowerCase()}`}</div>
            <div className="flex flex-wrap gap-1.5">
              {c.options.map((o) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={picks[ci] === o}
                  onClick={() => setPicks((p) => p.map((v, i) => (i === ci ? o : v)))}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-95 ${
                    picks[ci] === o ? "border-leaf-deep bg-leaf-deep text-cream" : "border-border bg-background hover:border-leaf-deep"
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        ))}

        {item.proteinOptions && (
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Choose protein</div>
            <div className="flex flex-wrap gap-1.5">
              {item.proteinOptions.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProtein(p)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-95 ${
                    protein === p ? "border-leaf-deep bg-leaf-deep text-cream" : "border-border bg-background hover:border-leaf-deep"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-brown">{isXmas ? "Same price for every protein." : PROTEIN_COPY}</p>
          </div>
        )}

        {item.category === "salad" && (
          <div className="rounded-xl border border-border bg-background">
            <button
              type="button"
              onClick={() => setExclOpen((o) => !o)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-leaf-deep"
              aria-expanded={exclOpen}
            >
              <span>
                Ingredients to leave out
                {excluded.length > 0 && (
                  <span className="ml-2 rounded-full bg-leaf-deep px-2 py-0.5 text-[10px] text-cream">{excluded.length}</span>
                )}
              </span>
              <ChevronDown className={`h-4 w-4 transition ${exclOpen ? "rotate-180" : ""}`} />
            </button>
            {exclOpen && (
              <div className="grid max-h-44 grid-cols-2 gap-1 overflow-y-auto border-t border-border p-2 animate-fade-in">
                {SALAD_INGREDIENTS.map((ing) => {
                  const active = excluded.includes(ing);
                  return (
                    <label
                      key={ing}
                      className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition ${
                        active ? "bg-leaf-deep/10 text-leaf-deep" : "hover:bg-secondary"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleExcluded(ing)}
                        className="h-3.5 w-3.5 accent-[var(--leaf-deep)]"
                      />
                      <span>{ing}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center gap-3 pt-1">
          <div className="inline-flex items-center rounded-full border border-border bg-background">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="inline-flex h-10 w-10 items-center justify-center text-leaf-deep transition hover:text-leaf-soft active:scale-90"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-7 text-center text-sm font-bold">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              aria-label="Increase quantity"
              className="inline-flex h-10 w-10 items-center justify-center text-leaf-deep transition hover:text-leaf-soft active:scale-90"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={onAdd}
            disabled={(isXmas && !!item.date && !christmasDayOpen(item.date)) || (isTreat && !treatsOpen())}
            className="btn-glow inline-flex h-11 flex-1 disabled:opacity-50 items-center justify-center gap-2 rounded-full bg-leaf-deep text-sm font-semibold text-white"
          >
            <ShoppingBasket className="h-4 w-4" /> {isXmas || isTreat ? "ORDER NOW" : "Add to Basket"}
          </button>
        </div>
        {chatText && (isTreat ? treatsOpen() : !(isXmas && item.date && !christmasDayOpen(item.date))) && (
          <button
            type="button"
            onClick={() => openChat({ text: chatText })}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-leaf-deep/40 bg-white text-sm font-semibold text-leaf-deep transition hover:bg-leaf-soft/10"
          >
            <MessageCircle className="h-4 w-4" /> Or order in chat
          </button>
        )}
      </div>
    </article>
  );
}

/** Small diet / prep labels, e.g. "Diabetic-friendly*" or "Vegetarian option". */
export function DishTags({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Labels">
      {tags.map((t) => (
        <li key={t} className="rounded-full border border-leaf-soft/40 bg-leaf-soft/10 px-2.5 py-0.5 text-[11px] font-semibold text-leaf-deep">{t}</li>
      ))}
    </ul>
  );
}
