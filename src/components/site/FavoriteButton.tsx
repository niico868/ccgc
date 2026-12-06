import { Heart } from "lucide-react";
import { useFavorite } from "@/lib/favorites";

/** Heart with a public count, sits over an item photo. */
export function FavoriteButton({ itemId, name, className = "" }: { itemId: string; name: string; className?: string }) {
  const { liked, count, showCount, toggle } = useFavorite(itemId);
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(); }}
      aria-pressed={liked}
      aria-label={liked ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      className={`fav-btn group/fav inline-flex h-9 items-center gap-1.5 rounded-full border border-white/70 bg-white/90 px-3 text-xs font-bold text-leaf-deep shadow-[0_6px_16px_rgba(31,90,53,0.18)] backdrop-blur ${className}`}
    >
      <Heart key={liked ? "on" : "off"} className={`h-4 w-4 transition-colors ${liked ? "fav-pop fill-[#E04A3A] text-[#E04A3A]" : "text-leaf-deep group-hover/fav:text-[#E04A3A]"}`} />
      {showCount && <span className="tabular-nums">{count}</span>}
    </button>
  );
}
