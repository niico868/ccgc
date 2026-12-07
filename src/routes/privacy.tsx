import { createFileRoute, Link } from "@tanstack/react-router";
import { Section } from "@/components/site/Section";

const TITLE = "Privacy Policy | Cathy's Clean Green Classics";
const DESC = "What Cathy's Clean Green Classics collects (including Google sign-in data), how we use it, who we share it with, how long we keep it and how to delete it.";
const URL = "https://cathyscleangreenclassics.com/privacy";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: Privacy,
});

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-8 text-display text-xl text-leaf-deep">{children}</h2>;
}

function Privacy() {
  const a = "font-semibold text-leaf-deep underline";
  return (
    <Section className="py-12">
      <div className="mx-auto max-w-2xl text-sm leading-relaxed text-foreground/85">
        <h1 className="text-display text-3xl text-leaf-deep lg:text-4xl">Privacy Policy</h1>
        <p className="mt-2 text-xs text-brown">Last updated: 7 December 2026</p>
        <p className="mt-4">
          This policy explains what information Cathy's Clean Green Classics ("we", "us", "our") collects when you use cathyscleangreenclassics.com (the "site"), including when you sign in with Google, how we use it, who we share it with, how long we keep it, and how you can have it deleted. We are a small food business in Trinidad &amp; Tobago, and you can reach us any time using the details at the end of this page.
        </p>

        <Heading>1. Information we collect</Heading>
        <p className="mt-2">We only collect what we need to take, prepare and deliver your orders and to run your account.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><b>Google sign-in (optional):</b> if you choose "Continue with Google", Google shares with us your <b>name</b>, <b>email address</b>, <b>profile picture</b> and a Google account identifier. We request only Google's basic sign-in permissions (openid, email and profile). We do not get your Google password, contacts, Gmail, Drive, calendar or any other Google data.</li>
          <li><b>Email sign-up (optional):</b> your first and last name, email address, phone number, password (stored only in encrypted, hashed form by our sign-in provider) and whether you want marketing emails.</li>
          <li><b>Account details:</b> saved delivery address and preferences, order history and Green Points.</li>
          <li><b>Order details:</b> your name, WhatsApp or phone number, optional email, delivery address and area or pickup location, chosen date, the items you order, payment method (bank transfer or cash), discount code, and any notes or drop-off instructions.</li>
          <li><b>Unfinished checkouts:</b> if you start checking out but do not finish, we save the name, WhatsApp number, email and delivery details you have entered so far, the items in your basket, and basic technical details (the website address and your browser type) so our team can follow up and help you complete the order.</li>
          <li><b>Allergy and dietary information:</b> anything you choose to tell us so we can prepare your food safely.</li>
          <li><b>Reviews:</b> your rating, review text and the display name you choose. Reviews are linked to your account and appear publicly only after we approve them.</li>
          <li><b>Contact form:</b> your name, email, optional phone number and your message.</li>
          <li><b>Favourites (hearts):</b> when you heart a menu item we store the item and a random ID created in your browser. This ID is not linked to your name or account.</li>
          <li><b>Chat assistant:</b> questions you type into the menu helper on the site are sent to our AI provider to generate an answer. We do not save chat conversations in our database; the conversation is kept only in your browser tab and clears when you close it.</li>
        </ul>
        <p className="mt-2">We do not collect card numbers on this site, and we do not use advertising or tracking cookies or third-party analytics on this site.</p>

        <Heading>2. Cookies and browser storage</Heading>
        <p className="mt-2">The site uses your browser's local storage, not advertising cookies, to remember things that make it work:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Your sign-in session, so you stay logged in.</li>
          <li>Your basket, chosen date, and the name and WhatsApp number you entered, so you do not have to type them again.</li>
          <li>The random favourites ID, whether you have seen our pop-up recently, and your music preference.</li>
        </ul>
        <p className="mt-2">You can clear this at any time by clearing your browser's site data. The site will still work, but your basket and sign-in will be reset.</p>

        <Heading>3. How we use your information</Heading>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>To create and sign you in to your account (including with Google) and keep it secure.</li>
          <li>To show your name and email on your account page and pre-fill your checkout details.</li>
          <li>To receive, prepare, confirm and deliver your orders, and to contact you about them by WhatsApp, phone or email.</li>
          <li>To follow up on unfinished checkouts so you do not lose your order.</li>
          <li>To run your order history and Green Points.</li>
          <li>To answer your messages, and to publish reviews we have approved.</li>
          <li>To show how many people have hearted each menu item and which item is most popular this week.</li>
          <li>To send news and offers by email, only if you opted in. You can opt out at any time.</li>
          <li>To keep business and tax records and meet our legal obligations.</li>
        </ul>
        <p className="mt-2">We do not sell your information, and we do not use it for advertising profiles or automated decisions about you.</p>

        <h2 id="google-user-data" className="mt-8 text-display text-xl text-leaf-deep">4. How we use Google user data</h2>
        <p className="mt-2">When you sign in with Google, we receive your name, email address, profile picture and Google account identifier. We use this Google user data only to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>create your account and sign you in;</li>
          <li>show your name and email address on your account and pre-fill your order details; and</li>
          <li>contact you about orders you place.</li>
        </ul>
        <p className="mt-2">Your Google user data is stored with your account by our database and sign-in provider, Supabase. We do not display or use your Google profile picture anywhere on the site. We do not:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>sell Google user data, or transfer it to anyone else except as needed to provide the site (Supabase and Cloudflare, below), for security, or where the law requires;</li>
          <li>use Google user data for advertising, retargeting, or personalised or interest-based ads;</li>
          <li>use Google user data to determine credit-worthiness or for lending purposes;</li>
          <li>use Google user data to train artificial intelligence or machine learning models; or</li>
          <li>allow any person to read your Google user data, except our own staff when needed to fulfil your order or provide support, with your consent, for security, or where the law requires.</li>
        </ul>
        <p className="mt-2">
          Our use and transfer of information received from Google APIs will adhere to the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer" className={a}>Google API Services User Data Policy</a>, including the Limited Use requirements.
        </p>
        <p className="mt-2">
          You can disconnect our site from your Google account at any time at{" "}
          <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer" className={a}>myaccount.google.com/connections</a>. To also delete the Google data we hold, ask us using the contact details below.
        </p>

        <Heading>5. Who we share information with</Heading>
        <p className="mt-2">We share information only with the service providers that help us run the site, who may only use it to provide their service to us, or where the law requires:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><b>Supabase</b> (database and sign-in provider): stores accounts, orders, unfinished checkouts, reviews, favourites and messages. <a href="https://supabase.com/privacy" target="_blank" rel="noreferrer" className={a}>Supabase privacy policy</a>.</li>
          <li><b>Cloudflare</b> (website hosting, security and the chat assistant's AI): delivers the site to your browser and processes chat questions. <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer" className={a}>Cloudflare privacy policy</a>.</li>
          <li><b>Google</b>: provides Google sign-in, if you choose to use it. <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className={a}>Google privacy policy</a>.</li>
          <li><b>WhatsApp</b>: receives your order details if you choose to send them to us there, or when we contact you there about your order.</li>
          <li><b>Delivery:</b> our delivery driver sees the name, phone number and address needed to deliver your order.</li>
        </ul>
        <p className="mt-2">These providers may process data on servers outside Trinidad &amp; Tobago, including in the United States.</p>

        <Heading>6. How we protect it</Heading>
        <p className="mt-2">All traffic to the site is encrypted (HTTPS). Your account data, including any Google user data, is encrypted in transit (TLS) and at rest (AES-256) by our database provider, Supabase. Passwords are stored only in hashed form. Database access is locked down so customers can only see their own account and orders, and only our authorised staff can see order and customer records.</p>

        <Heading>7. How long we keep it</Heading>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><b>Account and Google sign-in data:</b> until you delete your account or ask us to.</li>
          <li><b>Orders:</b> up to 6 years, for business and tax records.</li>
          <li><b>Unfinished checkouts:</b> up to 90 days.</li>
          <li><b>Contact messages:</b> up to 2 years.</li>
          <li><b>Reviews:</b> until you or we remove them.</li>
          <li><b>Favourites:</b> until you un-heart the item. The random ID is not linked to you.</li>
        </ul>

        <h2 id="delete" className="mt-8 text-display text-xl text-leaf-deep">8. Your choices and deleting your data</h2>
        <p className="mt-2">You can ask us to see, correct, export or delete your information, including all data we received from Google, or to stop marketing emails. To do this, email{" "}
          <a href="mailto:dfinetimerestaurant@gmail.com?subject=Delete%20my%20data" className={a}>dfinetimerestaurant@gmail.com</a> from the email on your account with the subject "Delete my data" (or "Access my data"). We will reply within 30 days. When we delete your account, your sign-in record, Google data, profile, reviews and saved details are removed. We may keep order records we are required to keep for tax purposes, but they will no longer be linked to an account.
        </p>

        <Heading>9. Children</Heading>
        <p className="mt-2">The site is meant for adults. We do not knowingly collect information from children under 13. A parent or guardian should place orders for children.</p>

        <Heading>10. Changes to this policy</Heading>
        <p className="mt-2">If we change this policy, we will update it on this page and change the date above. If we ever want to use Google user data in a new way, we will ask for your consent first.</p>

        <Heading>11. Contact us</Heading>
        <p className="mt-2">
          Cathy's Clean Green Classics, Trinidad &amp; Tobago.<br />
          Email <a href="mailto:dfinetimerestaurant@gmail.com" className={a}>dfinetimerestaurant@gmail.com</a> or call +1 868-488-4248. See also our <Link to="/terms" className={a}>Terms &amp; Conditions</Link>.
        </p>
      </div>
    </Section>
  );
}
