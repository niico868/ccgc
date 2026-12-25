import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { GoogleButton } from "@/components/site/GoogleButton";
import { rememberReturnTo } from "@/lib/return-to";
import { signInWithGoogle } from "./useGreenPoints";

/**
 * Google sign-in with an email option. Both come back to the Green Points page.
 * With a `label`, the Google button becomes one large button in our own style.
 */
export function SignIn({ className = "", label }: { className?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const google = async () => {
    setBusy(true);
    const problem = await signInWithGoogle();
    if (problem) {
      toast.error("Google sign-in didn't open. Please try again, or use your email.");
      setBusy(false);
    }
  };
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-3 ${className}`}>
      {label ? (
        <div className="w-full">
          <button
            type="button"
            onClick={() => void google()}
            disabled={busy}
            className="btn-glow btn-glow-warm h-14 w-full rounded-full bg-citrus px-8 text-xl font-bold text-charcoal-green focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-leaf-deep disabled:opacity-60"
          >
            {busy ? "Opening Google…" : label}
          </button>
          <p className="mt-3 text-center text-base">Signs you in with Google.</p>
        </div>
      ) : (
        <GoogleButton onClick={() => void google()} disabled={busy} />
      )}
      <Link
        to="/auth"
        search={{ mode: "signin" }}
        onClick={() => rememberReturnTo("/loyalty")}
        className={`gold-ink ${label ? "mx-auto" : ""} text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-leaf-deep`}
      >
        Use my email
      </Link>
    </div>
  );
}
