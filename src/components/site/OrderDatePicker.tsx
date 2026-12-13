import { useBasket } from "@/lib/basket";
import { saladDaysAhead } from "@/lib/fulfillment";
import { christmasDayLabel } from "@/lib/christmas-lunch";
import { Gift } from "lucide-react";

export function OrderDatePicker() {
  const { fulfillmentDate, setFulfillmentDate, unavailableLines, christmasDate, christmasConflict } = useBasket();
  const days = saladDaysAhead(6);

  // A Christmas lunch fixes the date: show it instead of asking again.
  if (christmasDate || christmasConflict) {
    return (
      <div className="border-y border-border py-5">
        <div className="text-display text-xl text-leaf-deep">Your delivery or pickup date</div>
        {christmasConflict ? (
          <div role="alert" className="mt-3 text-sm text-coral">{christmasConflict}</div>
        ) : (
          <>
            <p className="mt-3 inline-flex items-center gap-2 rounded-lg border border-leaf-soft/40 bg-leaf-soft/10 px-4 py-3 text-sm font-semibold text-leaf-deep sm:ml-4">
              <Gift className="h-4 w-4 text-coral" /> {christmasDayLabel(christmasDate!)}
              <span className="font-normal text-brown">· set by your Christmas lunch</span>
            </p>
            {!!unavailableLines.length && (
              <div role="alert" className="mt-3 text-sm text-coral">
                Not made on {christmasDayLabel(christmasDate!)}: {unavailableLines.map((l) => l.name).join(", ")}. Please remove {unavailableLines.length === 1 ? "it" : "them"} and order {unavailableLines.length === 1 ? "it" : "them"} for another day.
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="border-y border-border py-5">
      <label htmlFor="order-date" className="text-display text-xl text-leaf-deep">Choose your delivery or pickup date</label>
      <select id="order-date" aria-label="Delivery or pickup date" value={fulfillmentDate} onChange={(e) => setFulfillmentDate(e.target.value)} className="mt-3 h-12 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground sm:max-w-md sm:ml-4">
        {!days.some((d) => d.value === fulfillmentDate) && <option value={fulfillmentDate}>Choose an available date</option>}
        {days.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
      </select>
      {!!unavailableLines.length && <div role="alert" className="mt-3 text-sm text-coral">Not available for this week: {unavailableLines.map((l) => l.name).join(", ")}. Remove these meals from your basket or change the date back.</div>}
    </div>
  );
}
