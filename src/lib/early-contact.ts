// Name and WhatsApp number asked for on the basket page, before checkout,
// so every unfinished order can be followed up. Kept on this device only.
const KEY = "cgcc.contact.v1";

export type EarlyContact = { name: string; phone: string };

export function readEarlyContact(): EarlyContact {
  if (typeof window === "undefined") return { name: "", phone: "" };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<EarlyContact>;
    return { name: typeof v.name === "string" ? v.name : "", phone: typeof v.phone === "string" ? v.phone : "" };
  } catch {
    return { name: "", phone: "" };
  }
}

export function writeEarlyContact(c: EarlyContact): void {
  try { localStorage.setItem(KEY, JSON.stringify({ name: c.name.slice(0, 200), phone: c.phone.slice(0, 40) })); } catch { /* private mode */ }
}
