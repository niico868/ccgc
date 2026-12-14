import { Camera } from "lucide-react";

/** Small label on a photo: tells visitors it's Cathy's own food, not a stock picture. */
export function RealPhotoTag({ className = "" }: { className?: string }) {
  return (
    <span
      className={`pointer-events-none inline-flex items-center gap-1 rounded-full bg-[#1B1712]/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm ${className}`}
    >
      <Camera className="h-3.5 w-3.5" aria-hidden="true" /> Actual product photo
    </span>
  );
}
