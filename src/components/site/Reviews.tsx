import { useEffect, useState } from "react";
import { Heart, MessageSquareHeart, Quote, Star } from "lucide-react";
import { toast } from "sonner";
import { Garland } from "./Garland";
import { supabase } from "@/integrations/supabase/client";

type Review = {
  id: string;
  author_name: string;
  body: string;
  rating: number;
  status: string;
  created_at: string;
};

const SEED: Review[] = [
  { id: "seed-1", author_name: "Aaliyah R", body: "We used Cathy's salads for a brunch event and it was a huge hit. The bowls were not only delicious but also added a easy eating touch to the whole experience. Guests loved it. Highly recommend for any event.", rating: 5, status: "approved", created_at: new Date().toISOString() },
  { id: "seed-2", author_name: "Simone John", body: "Clean green classics is an amazing spot for anyone looking for delicious and healthy food. Their menu offers a great variety of fresh salads, nutritious meals, but I would suggest placing some healthy desserts on the menu (everything is already so guilt-free).", rating: 5, status: "approved", created_at: new Date().toISOString() },
  { id: "seed-3", author_name: "Clinton Moreno", body: "The boss lady suggested the tuna salad the last time I ordered and it DID NOT DISAPPOINT, definitely my new fav. Literally sped here to leave a review.", rating: 5, status: "approved", created_at: new Date().toISOString() },
];

const RATING_WORDS = ["", "Not for me", "It was okay", "Good", "Really good", "Loved it!"];
export const REVIEW_ANCHOR = "leave-a-review";

export function Reviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState(""); // hidden honeypot, real visitors never fill it
  const [submitting, setSubmitting] = useState(false);
  const [sentAs, setSentAs] = useState<string | null>(null);

  useEffect(() => {
    void Promise.resolve(
      supabase.from("reviews").select("id,author_name,body,rating,status,created_at").eq("status", "approved").order("created_at", { ascending: false }).limit(9),
    ).then(({ data }) => {
      const approved = (data ?? []) as Review[];
      setReviews(approved.length > 0 ? approved : SEED);
    }).catch(() => setReviews(SEED));

    supabase.auth.getUser().then(async ({ data }) => {
      const u = data.user;
      if (!u) return;
      setUserId(u.id);
      const { data: p } = await supabase.from("profiles").select("first_name,last_name").eq("id", u.id).maybeSingle();
      const full = [p?.first_name, p?.last_name].filter(Boolean).join(" ").trim();
      if (full) setName((n) => n || full);
    }).catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanBody = body.trim();
    if (cleanName.length < 2) { toast.error("Please add your name."); return; }
    if (cleanBody.length < 4) { toast.error("Tell us a bit more (4+ characters)."); return; }
    setSubmitting(true);
    let { error } = await supabase.rpc("submit_review", { _name: cleanName, _rating: rating, _body: cleanBody, _website: website });
    // Before the database update is run, signed-in visitors can still post the old way.
    if (error && error.code === "PGRST202" && userId) {
      ({ error } = await supabase.from("reviews").insert({ user_id: userId, author_name: cleanName, rating, body: cleanBody }));
    }
    setSubmitting(false);
    if (error) {
      toast.error(error.code === "PGRST202" ? "Reviews are being set up. Please try again soon." : error.message);
      return;
    }
    setSentAs(cleanName);
    setBody("");
  };

  const shown = hover || rating;

  return (
    <>
      <div className="grid gap-5 md:grid-cols-3">
        {reviews.map((r) => (
          <figure key={r.id} className="card-lift rounded-[26px] border border-leaf-soft/20 bg-white/85 p-7 shadow-[0_18px_35px_rgba(31,90,53,0.1)] backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <Quote className="h-7 w-7 text-citrus" />
              <div className="flex" aria-label={`${r.rating} out of 5 stars`}>
                {Array.from({ length: r.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-citrus text-citrus" />
                ))}
              </div>
            </div>
            <blockquote className="mt-3 text-sm leading-relaxed text-foreground/90">&ldquo;{r.body}&rdquo;</blockquote>
            <figcaption className="mt-4 text-xs font-semibold uppercase tracking-wider text-brown">{publicName(r.author_name)}</figcaption>
          </figure>
        ))}
      </div>

      <div className="reveal relative mx-auto mt-16 max-w-3xl">
      <Garland size="card" className="absolute inset-x-6 -top-6 z-10" />
      <div id={REVIEW_ANCHOR} className="relative scroll-mt-28 overflow-hidden rounded-[30px] border-2 border-leaf-deep/20 bg-white shadow-[0_28px_60px_-24px_rgba(31,90,53,0.45)]">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#E9C94C,#6FAF6B,#1F5A35)]" />
        <div className="grid md:grid-cols-[0.9fr_1.1fr]">
          <div className="flex flex-col justify-center gap-3 bg-[linear-gradient(160deg,#1F5A35,#123d22)] px-7 py-8 text-white">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-citrus text-leaf-deep shadow-lg"><MessageSquareHeart className="h-6 w-6" /></span>
            <h3 className="text-display text-2xl leading-tight lg:text-3xl">Enjoyed your bowl? Tell us!</h3>
            <p className="text-sm leading-relaxed text-white/85">
              No account needed. Type your review right here and hit send. Your words help other people find clean, green food, and Cathy reads every one.
            </p>
          </div>

          <div className="px-6 py-7 lg:px-8">
            {sentAs ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 py-6 text-center" role="status">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F9EC] text-leaf-deep"><Heart className="h-7 w-7 fill-current" /></span>
                <div className="text-display text-2xl text-leaf-deep">Thank you, {sentAs}!</div>
                <p className="max-w-xs text-sm text-brown">Your review is in. It will show on the site once Cathy's team gives it a quick look.</p>
                <button type="button" onClick={() => setSentAs(null)} className="mt-1 text-sm font-semibold text-leaf-deep underline underline-offset-2">Write another</button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4" noValidate>
                <div>
                  <div className="text-sm font-semibold text-[#123d22]">Your rating</div>
                  <div className="mt-1 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        onMouseEnter={() => setHover(n)}
                        aria-label={`Rate ${n} star${n > 1 ? "s" : ""}`}
                        aria-pressed={n === rating}
                        className="cursor-pointer rounded-full p-1 transition hover:scale-110 active:scale-95"
                      >
                        <Star className={`h-8 w-8 transition-colors ${n <= shown ? "fill-citrus text-citrus" : "text-muted-foreground/50"}`} />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-medium text-brown">{RATING_WORDS[shown]}</span>
                  </div>
                </div>
                <label className="block">
                  <span className="text-sm font-semibold text-[#123d22]">Your name</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                    autoComplete="given-name"
                    placeholder="e.g. Aaliyah R"
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-leaf-deep"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-semibold text-[#123d22]">Your review</span>
                  <textarea
                    rows={4}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    maxLength={1000}
                    placeholder="What did you order? What did you love?"
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-leaf-deep"
                  />
                </label>
                <label aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  Website
                  <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-brown">{body.length}/1000</span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-glow inline-flex h-12 items-center justify-center rounded-full bg-leaf-deep px-7 text-sm font-semibold text-cream disabled:opacity-60"
                  >
                    {submitting ? "Sending…" : "Send my review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
      </div>
    </>
  );
}

/** Never show an email address or phone number as a reviewer's name on the public site. */
function publicName(name: string) {
  const n = (name ?? "").trim();
  if (!n || n.includes("@") || /\d{5,}/.test(n)) return "Cathy's customer";
  return n;
}
