import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * The Christmas 2026 page is switched off. Old links (WhatsApp, Instagram, Google) land on the
 * home page instead of an error. The redirect is temporary (302) so the address can be used again
 * next year; the page itself is in git history, before December 24, 2026.
 */
export const Route = createFileRoute("/christmas")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 302 });
  },
});
