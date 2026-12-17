import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { PromoPopup } from "./PromoPopup";
import { ThemePlayer } from "./ThemePlayer";
import { SignupCtaBand } from "./SignupCtaBand";
import { ChatWidget } from "./ChatWidget";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";

export function SiteLayout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [signedIn, setSignedIn] = useState(false);
  const hideFooter = pathname === "/contact";
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const hideChat = pathname.startsWith("/admin");
  const hideSignupBand = pathname === "/auth" || pathname === "/account" || pathname === "/christmas" || signedIn;
  // Google OAuth verification: the home page and legal pages must be readable without a sign-in prompt covering them.
  // Never cover the order path: Christmas, menu items, basket and checkout stay clear of the sign-up popup.
  const hidePromoPopup =
    ["/", "/privacy", "/terms", "/auth", "/christmas", "/basket", "/checkout"].includes(pathname) || pathname.startsWith("/menu/");

  useScrollReveal(pathname);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* The admin page has its own slim bar: no basket, account or site menu there. */}
      {!isAdmin && <Header />}
      <main className="flex-1">{children}</main>
      {!hideSignupBand && <SignupCtaBand />}
      {!hideFooter && <Footer />}
      {!hidePromoPopup && <PromoPopup />}
      <ThemePlayer />
      {!hideChat && <ChatWidget />}
      <Toaster richColors position="top-center" />
    </div>
  );
}
