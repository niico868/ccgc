import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { GoogleButton } from "@/components/site/GoogleButton";
import { rememberReturnTo } from "@/lib/return-to";
import { signInWithGoogle } from "./useGreenPoints";

/** Google button with an email option beside it. Both come back to the Green Points page. */
export function SignIn({ className = "" }: { className?: string }) {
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
      <GoogleButton onClick={() => void google()} disabled={busy} />
      <Link
        to="/auth"
        search={{ mode: "signin" }}
        onClick={() => rememberReturnTo("/loyalty")}
        className="gold-ink text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-leaf-deep"
      >
        Use my email
      </Link>
    </div>
  );
}
