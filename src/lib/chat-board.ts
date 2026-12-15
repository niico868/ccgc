/**
 * Saves website chats to the message board (Admin > Chats). Every call is
 * best-effort: if the database is slow or the board tables are not set up yet,
 * the chat keeps working and nothing is shown to the visitor.
 */
import { supabase } from "@/integrations/supabase/client";
import type { ChatTurn } from "./chat-knowledge";

const ID_KEY = "ccgc-chat-board-v1";

type BoardId = { id: string; secret: string };
type Flags = { order?: boolean; follow_up?: boolean; handoff?: boolean };

// The board tables are not in the generated types yet.
const db = supabase as unknown as {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ error: { message: string } | null }>;
};

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16),
  );
}

/** One id + secret per browser tab session, so a chat stays one thread on the board. */
export function boardId(): BoardId {
  try {
    const raw = sessionStorage.getItem(ID_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BoardId;
      if (parsed?.id && parsed?.secret) return parsed;
    }
  } catch {
    /* fall through */
  }
  const fresh = { id: uuid(), secret: uuid() };
  try {
    sessionStorage.setItem(ID_KEY, JSON.stringify(fresh));
  } catch {
    /* storage blocked: the chat is still saved for this page view */
  }
  return fresh;
}

export async function logChat(lines: ChatTurn[], flags: Flags = {}) {
  try {
    const { id, secret } = boardId();
    const page = typeof window !== "undefined" ? window.location.pathname : "";
    const { error } = await db.rpc("chat_log", {
      _conversation: id,
      _secret: secret,
      _page: page,
      _messages: lines.slice(-10),
      _flags: flags,
    });
    if (error) console.warn("chat board:", error.message);
  } catch (e) {
    console.warn("chat board unavailable", e);
  }
}

export async function saveChatContact(name: string, contact: string) {
  const { id, secret } = boardId();
  // Make sure the conversation row exists before adding the contact.
  await logChat([]);
  const { error } = await db.rpc("chat_set_contact", { _conversation: id, _secret: secret, _name: name, _contact: contact });
  if (error) throw new Error(error.message);
}

/**
 * Words that show a visitor is thinking about buying. The model also tags these
 * replies with [ORDER]; this catches the obvious ones even if it forgets.
 */
const ORDER_WORDS =
  /\b(order|ordering|buy|purchase|i want|i'?d like|i would like|i'?ll take|can i get|reserve|book|deliver|delivery|pick ?up|collect|how do i pay|payment|deposit|total|quantity|\d+\s*(x|dozen|cakes?|pastelles?|packages?|bottles?|juices?))\b/i;

export function looksOrderRelevant(text: string) {
  return ORDER_WORDS.test(text);
}

/**
 * Sends a Christmas treat order request to the board, tied to the visitor's
 * chat, with their name and WhatsApp. Unlike logChat this throws, so the page
 * can tell the visitor when the order did not go through.
 */
export async function sendOrderRequest(message: string, name: string, contact: string) {
  const { id, secret } = boardId();
  const page = typeof window !== "undefined" ? window.location.pathname : "";
  const { error } = await db.rpc("chat_log", {
    _conversation: id,
    _secret: secret,
    _page: page,
    _messages: [{ role: "user", content: message }],
    _flags: { order: true, follow_up: true },
  });
  if (error) throw new Error(error.message);
  const res = await db.rpc("chat_set_contact", { _conversation: id, _secret: secret, _name: name, _contact: contact });
  if (res.error) throw new Error(res.error.message);
}
