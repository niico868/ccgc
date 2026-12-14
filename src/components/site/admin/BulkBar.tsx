import { useState } from "react";
import { Button } from "@/components/ui/button";

export type BulkAction = {
  label: string;
  icon?: React.ReactNode;
  onRun: () => void | Promise<void>;
  /** Destructive actions ask once more, in place, before running. */
  danger?: string;
};

/** The bar that appears when rows are ticked: what is selected and what you can do with it. */
export function BulkBar({
  count,
  noun,
  actions,
  onClear,
  busy,
}: {
  count: number;
  noun: string;
  actions: BulkAction[];
  onClear: () => void;
  busy?: boolean;
}) {
  const [confirming, setConfirming] = useState<BulkAction | null>(null);
  if (!count) return null;
  const run = async (a: BulkAction) => {
    setConfirming(null);
    await a.onRun();
  };
  return (
    <div className="sticky top-28 z-20 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-leaf-deep bg-white p-3 shadow-lg">
      <span className="mr-2 font-bold text-leaf-deep">
        {count} {noun}
        {count === 1 ? "" : "s"} selected
      </span>
      {confirming ? (
        <>
          <span className="font-semibold text-coral">{confirming.danger}</span>
          <Button
            variant="destructive"
            size="sm"
            disabled={busy}
            onClick={() => void run(confirming)}
          >
            Yes, {confirming.label.toLowerCase()}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirming(null)}>
            Keep them
          </Button>
        </>
      ) : (
        <>
          {actions.map((a) => (
            <Button
              key={a.label}
              size="sm"
              variant={a.danger ? "destructive" : "outline"}
              disabled={busy}
              onClick={() => (a.danger ? setConfirming(a) : void run(a))}
            >
              {a.icon}
              {a.label}
            </Button>
          ))}
          <button onClick={onClear} className="ml-auto text-sm font-semibold text-brown underline">
            Clear selection
          </button>
        </>
      )}
    </div>
  );
}
