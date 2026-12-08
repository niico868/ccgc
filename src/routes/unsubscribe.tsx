import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Section } from "@/components/site/Section";
import { supabase } from "@/integrations/supabase/client";
import { privatePageHead } from "@/lib/private-page-head";

export const Route = createFileRoute("/unsubscribe")({
  head: () =>
    privatePageHead(
      "Unsubscribe | Cathy's Clean Green Classics",
      "Stop emails from Cathy's Clean Green Classics.",
    ),
  component: UnsubscribePage,
});

type State = "ready" | "working" | "done" | "invalid" | "error";

function UnsubscribePage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [state, setState] = useState<State>("ready");

  // Read the link on the client only, so the page never renders someone's email on the server.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setEmail(q.get("e") ?? "");
    setToken(q.get("t") ?? "");
    if (!q.get("e") || !q.get("t")) setState("invalid");
  }, []);

  const confirm = async () => {
    setState("working");
    const { data, error } = await supabase.rpc(
      "unsubscribe_email" as never,
      { _email: email, _token: token } as never,
    );
    if (error) {
      setState("error");
      return;
    }
    setState(data ? "done" : "invalid");
  };

  return (
    <Section className="py-20">
      <div className="mx-auto max-w-lg rounded-2xl border-2 border-border bg-white p-8 text-center shadow-sm">
        <h1 className="text-display text-3xl text-leaf-deep">Email preferences</h1>
        {state === "done" ? (
          <p className="mt-4 text-base text-brown">
            You're unsubscribed. <b>{email}</b> won't get any more emails from us. We'll still
            message you on WhatsApp about orders you place.
          </p>
        ) : state === "invalid" ? (
          <p className="mt-4 text-base text-brown">
            This unsubscribe link isn't complete. Please use the link from the bottom of our email,
            or email{" "}
            <a
              className="text-leaf-deep underline"
              href="mailto:dfinetimerestaurant@gmail.com?subject=Unsubscribe"
            >
              dfinetimerestaurant@gmail.com
            </a>{" "}
            and we'll take you off the list.
          </p>
        ) : (
          <>
            <p className="mt-4 text-base text-brown">
              Stop all emails from Cathy's Clean Green Classics to <b>{email || "your address"}</b>?
            </p>
            <button
              onClick={() => void confirm()}
              disabled={state === "working" || !email}
              className="mt-6 rounded-xl bg-leaf-deep px-6 py-3 text-base font-semibold text-cream disabled:opacity-60"
            >
              {state === "working" ? "Unsubscribing…" : "Yes, unsubscribe me"}
            </button>
            {state === "error" && (
              <p className="mt-3 text-sm text-coral">Something went wrong. Please try again.</p>
            )}
          </>
        )}
        <div className="mt-8">
          <Link to="/" className="text-sm text-leaf-deep underline">
            Back to the website
          </Link>
        </div>
      </div>
    </Section>
  );
}
