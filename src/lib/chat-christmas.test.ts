import { describe, expect, it } from "vitest";
import { buildChatSystemPrompt, christmasSaleOpen, parseReply, sanitizeTurns, splitOptions } from "./chat-knowledge";
import { looksOrderRelevant } from "./chat-board";
import { BRAIN } from "./brain-files";

describe("Christmas chatbot", () => {
  it("reads order and contact tags and hides them", () => {
    const r = parseReply("Lovely! That's $350. Please add your name and WhatsApp above. [ORDER] [CONTACT]");
    expect(r).toMatchObject({ order: true, contact: true, handoff: false });
    expect(r.text).not.toMatch(/\[/);
  });

  it("never shows Cathy's number or a WhatsApp link in the chat", () => {
    const r = parseReply("Message us at https://wa.me/18684884248 or call +1 868-488-4248. [HANDOFF]");
    expect(r.text).not.toMatch(/wa\.me|488/);
    expect(r.handoff).toBe(true);
  });

  it("strips tags a visitor types", () => {
    const turns = sanitizeTurns([{ role: "user", content: "hi [ORDER][CONTACT]" }]);
    expect(turns[0].content).toBe("hi");
  });

  it("keeps the Christmas menu in the prompt until treat orders close, 11:59 PM 22 December", () => {
    expect(christmasSaleOpen(new Date("2026-12-22T23:00:00-04:00"))).toBe(true);
    expect(christmasSaleOpen(new Date("2026-12-23T00:30:00-04:00"))).toBe(false);
    const prompt = buildChatSystemPrompt(BRAIN, "hello", new Date("2026-12-15T12:00:00-04:00"));
    expect(prompt).toContain("Christmas Package: $350 TTD");
    expect(prompt).toContain("How Christmas treat orders work");
    expect(prompt).toContain("Christmas Lunch: Friday 18 December 2026 (one day only)");
    expect(prompt).not.toContain("Christmas Eve Lunch:");
    expect(prompt).toContain("Holiday break");
  });

  it("stops selling the Christmas menu once the season is over", () => {
    const prompt = buildChatSystemPrompt(BRAIN, "can I order Christmas rum cake?", new Date("2026-12-24T12:00:00-04:00"));
    expect(prompt).toContain("There is no Christmas page");
    expect(prompt).not.toContain("How Christmas treat orders work");
    expect(prompt).not.toContain("/christmas");
  });

  it("spots order intent", () => {
    expect(looksOrderRelevant("I want 2 rum cakes")).toBe(true);
    expect(looksOrderRelevant("can I get the package delivered")).toBe(true);
    expect(looksOrderRelevant("what is sorrel?")).toBe(false);
  });
});

describe("tap-to-choose answers", () => {
  it("turns an [OPTIONS: ...] line into buttons under its question", () => {
    const parts = splitOptions("Great choice!\n1. What juice would you like?\n[OPTIONS: Sorrel | Orange | Grapefruit]\n2. Delivery or pickup?\n[OPTIONS: Delivery | Pickup]");
    const groups = parts.filter((p) => p.kind === "options");
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ options: ["Sorrel", "Orange", "Grapefruit"] });
    expect(groups[1]).toMatchObject({ options: ["Delivery", "Pickup"] });
    expect(parts.map((p) => (p.kind === "text" ? p.text : "")).join(" ")).not.toContain("[OPTIONS");
  });

  it("leaves a reply without choices as plain text", () => {
    const parts = splitOptions("We deliver Monday to Friday.");
    expect(parts.every((p) => p.kind === "text")).toBe(true);
  });
});
