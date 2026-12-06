// Builds a spreadsheet-friendly CSV of admin orders (opens in Excel, Google Sheets, Numbers).

type CsvItem = {
  product_name: string;
  quantity: number;
  protein: string | null;
  size: string | null;
  excluded_ingredients: string | null;
  item_instructions: string | null;
};

type CsvOrder = {
  id: string;
  order_ref: string;
  created_at: string;
  required_fulfillment_date: string | null;
  simple_status: string;
  customer_name: string | null;
  phone: string | null;
  email: string | null;
  fulfillment: string | null;
  pickup_location: string | null;
  delivery_address: string | null;
  delivery_zone: string | null;
  fulfillment_window: string | null;
  payment_method: string | null;
  payment_received: boolean;
  subtotal: number;
  delivery_fee: number;
  discount_code: string | null;
  discount_amount: number;
  total: number;
  allergy_info: string | null;
  notes: string | null;
  drop_off_instructions: string | null;
  admin_note: string | null;
};

const HEADERS = [
  "Order #", "Placed", "Required date", "Status", "Customer", "Phone", "Email",
  "Pickup or delivery", "Pickup location", "Delivery address", "Zone", "Time window",
  "Payment method", "Paid", "Subtotal", "Delivery fee", "Discount code", "Discount", "Total",
  "Items", "Item count", "Allergies", "Notes", "Drop-off instructions", "Internal note",
];

function cell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  // Stop spreadsheet apps from treating customer text as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function itemSummary(items: CsvItem[]): string {
  return items
    .map((i) => {
      const extras = [i.protein, i.size].filter(Boolean).join(", ");
      const notes = [i.excluded_ingredients && `no ${i.excluded_ingredients}`, i.item_instructions].filter(Boolean).join("; ");
      return `${i.quantity}x ${i.product_name}${extras ? ` (${extras})` : ""}${notes ? ` [${notes}]` : ""}`;
    })
    .join(" | ");
}

export function ordersToCsv(orders: CsvOrder[], itemsByOrder: Record<string, CsvItem[]>): string {
  const rows = orders.map((o) => {
    const items = itemsByOrder[o.id] ?? [];
    return [
      o.order_ref,
      new Date(o.created_at).toLocaleString("en-TT", { timeZone: "America/Port_of_Spain" }),
      o.required_fulfillment_date ?? "",
      o.simple_status,
      o.customer_name, o.phone, o.email,
      o.fulfillment, o.pickup_location, o.delivery_address, o.delivery_zone, o.fulfillment_window,
      o.payment_method, o.payment_received ? "Yes" : "No",
      o.subtotal, o.delivery_fee, o.discount_code, o.discount_amount, o.total,
      itemSummary(items), items.reduce((s, i) => s + i.quantity, 0),
      o.allergy_info, o.notes, o.drop_off_instructions, o.admin_note,
    ].map(cell).join(",");
  });
  return [HEADERS.map(cell).join(","), ...rows].join("\r\n");
}

export function downloadCsv(filename: string, csv: string) {
  // The BOM makes Excel read accents and symbols correctly.
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
