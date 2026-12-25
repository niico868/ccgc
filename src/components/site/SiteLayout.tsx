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
import { decorUp } from "@/lib/holiday-assets";
import { Garland } from "./Garland";
import { Snowfall } from "./Snowfall";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";

export function SiteLayout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [signedIn, setSignedIn] = useState(false);
  const hideFooter = pathname === "/contact";
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const hideChat = pathname.startsWith("/admin");
  const hideSignupBand = pathname === "/auth" || pathname === "/account" || pathname === "/loyalty" || signedIn;
  // Google OAuth verification: the home page and legal pages must be readable without a sign-in prompt covering them.
  // Never cover the order path: menu items, basket and checkout stay clear of the sign-up popup.
  const hidePromoPopup =
    ["/", "/loyalty", "/privacy", "/terms", "/auth", "/basket", "/checkout"].includes(pathname) || pathname.startsWith("/menu/");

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
      {/* Christmas: ten seconds of snow on arrival, and a garland under the site bar. The home and Green Points pages hang their own over the hero. */}
      {!isAdmin && decorUp() && <Snowfall tone="light" />}
      {!isAdmin && pathname !== "/" && pathname !== "/loyalty" && <Garland />}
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
