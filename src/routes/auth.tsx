import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Section } from "@/components/site/Section";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { privatePageHead } from "@/lib/private-page-head";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({
    mode: (s.mode === "signup" ? "signup" : "signin") as "signin" | "signup",
  }),
  head: () => privatePageHead("Sign in | Cathy's Clean Green Classics", "Sign in or create your Cathy's Clean Green Classics account to keep your order history."),
  component: AuthPage,
});

const signupSchema = z.object({
  first_name: z.string().min(1).max(80),
  last_name: z.string().min(1).max(80),
  email: z.string().email().max(255),
  phone: z.string().min(7).max(30),
  password: z.string().min(8).max(72),
  confirm: z.string(),
  marketing_opt_in: z.boolean(),
}).refine((d) => d.password === d.confirm, { message: "Passwords don't match", path: ["confirm"] });

function AuthPage() {
  const { mode } = useSearch({ from: "/auth" });
  const navigate = useNavigate();
  const isSignup = mode === "signup";
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [form, setForm] = useState({
    first_name: "", last_name: "", email: "", phone: "",
    password: "", confirm: "", marketing_opt_in: true, stay: true,
  });
  const set = <K extends keyof typeof form>(k: K) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const input = "h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none focus:border-leaf-deep";

  const google = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/account` },
    });
    if (error) { toast.error(error.message ?? "Google sign-in failed"); setLoading(false); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignup) {
        const parsed = signupSchema.parse(form);
        const { error } = await supabase.auth.signUp({
          email: parsed.email,
          password: parsed.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              first_name: parsed.first_name,
              last_name: parsed.last_name,
              phone: parsed.phone,
              marketing_opt_in: parsed.marketing_opt_in,
            },
          },
        });
        if (error) throw error;
        toast.success("Welcome! Your account is ready.");
        navigate({ to: "/account" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (error) throw error;
        toast.success("Signed in.");
        navigate({ to: "/account" });
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Something went wrong");
    } finally { setLoading(false); }
  };

  const sendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) { toast.error("We couldn't send the email. Please try again in a few minutes."); return; }
    toast.success("If that email has an account, a reset link is on its way.");
    setForgot(false);
  };

  if (forgot) {
    return (
      <Section className="py-12">
        <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-7 shadow-card lg:p-9">
          <h1 className="text-display text-2xl text-leaf-deep">Reset your password</h1>
          <p className="mt-1 text-sm text-brown">Enter your account email and we'll send you a link to choose a new password.</p>
          <form onSubmit={sendReset} className="mt-5 space-y-3">
            <input required type="email" placeholder="Email" value={form.email} onChange={set("email")} className={input} />
            <button type="submit" disabled={loading} className="h-12 w-full rounded-xl bg-leaf-deep text-sm font-semibold text-cream hover:opacity-90 disabled:opacity-60">
              {loading ? "Please wait…" : "Send reset link"}
            </button>
          </form>
          <button type="button" onClick={() => setForgot(false)} className="mt-4 text-sm font-semibold text-leaf-deep underline">Back to sign in</button>
        </div>
      </Section>
    );
  }

  return (
    <Section className="py-12">
      <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-7 shadow-card lg:p-9">
        <div className="mb-2 flex gap-2 rounded-full bg-secondary p-1">
          <Link to="/auth" search={{ mode: "signin" }} className={`flex-1 rounded-full px-4 py-2 text-center text-sm font-semibold ${!isSignup ? "bg-leaf-deep text-cream" : "text-leaf-deep"}`}>Sign in</Link>
          <Link to="/auth" search={{ mode: "signup" }} className={`flex-1 rounded-full px-4 py-2 text-center text-sm font-semibold ${isSignup ? "bg-leaf-deep text-cream" : "text-leaf-deep"}`}>Create account</Link>
        </div>

        <h1 className="mt-5 text-display text-2xl text-leaf-deep">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-1 text-sm text-brown">Save your order history and reorder faster.</p>

        {/* Follows Google's Sign in with Google branding guidelines (light theme): white fill, #747775 1px stroke,
            #1F1F1F Google Sans Medium 14/20, standard colour "G" at 20px, 12px / 10px / 12px padding.
            https://developers.google.com/identity/branding-guidelines */}
        <button
          type="button"
          onClick={google}
          disabled={loading}
          className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-full border border-[#747775] bg-white pl-3 pr-3 text-[14px] leading-5 text-[#1F1F1F] transition-colors hover:bg-[#F8FAFF] disabled:opacity-60"
          style={{ fontFamily: "'Google Sans', Roboto, Arial, sans-serif", fontWeight: 500 }}
        >
          <svg aria-hidden="true" className="mr-[10px] h-5 w-5 shrink-0" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
          Continue with Google
        </button>
        <p className="mt-2 text-center text-xs leading-relaxed text-brown">
          By continuing, you agree to our{" "}
          <Link to="/terms" className="font-semibold text-leaf-deep underline underline-offset-2">Terms &amp; Conditions</Link>{" "}
          and{" "}
          <Link to="/privacy" className="font-semibold text-leaf-deep underline underline-offset-2">Privacy Policy</Link>.
          Google sign-in shares only your name, email address, profile picture and account ID with us.
        </p>
        <div className="my-4 text-center text-xs text-muted-foreground">or with email</div>

        <form onSubmit={submit} className="space-y-3">
          {isSignup && (
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="First name" value={form.first_name} onChange={set("first_name")} className={input} />
              <input required placeholder="Last name" value={form.last_name} onChange={set("last_name")} className={input} />
            </div>
          )}
          <input required type="email" placeholder="Email" value={form.email} onChange={set("email")} className={input} />
          {isSignup && (
            <input required type="tel" placeholder="Phone" value={form.phone} onChange={set("phone")} className={input} />
          )}
          <input required type="password" placeholder="Password" value={form.password} onChange={set("password")} className={input} />
          {isSignup && (
            <input required type="password" placeholder="Confirm password" value={form.confirm} onChange={set("confirm")} className={input} />
          )}
          {isSignup && (
            <label className="flex items-start gap-2 text-xs text-brown">
              <input type="checkbox" checked={form.marketing_opt_in} onChange={set("marketing_opt_in")} className="mt-0.5" />
              Keep me up to date on news and exclusive offers via email
            </label>
          )}
          <label className="flex items-center gap-2 text-xs text-brown">
            <input type="checkbox" checked={form.stay} onChange={set("stay")} />
            Stay signed in
          </label>
          {!isSignup && (
            <button type="button" onClick={() => setForgot(true)} className="text-xs font-semibold text-leaf-deep underline">Forgot password?</button>
          )}
          <button type="submit" disabled={loading} className="h-12 w-full rounded-xl bg-leaf-deep text-sm font-semibold text-cream hover:opacity-90 disabled:opacity-60">
            {loading ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
          </button>
        </form>
      </div>
    </Section>
  );
}
