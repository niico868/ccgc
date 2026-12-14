import { MessageCircle, Mail, Phone, UserRound } from "lucide-react";
import { customerWaLink } from "@/lib/whatsapp";
import { STATUS_LABEL, type AdminOrder, type AdminOrderItem } from "./orders-data";

const money = (n: number | string) => `$${Number(n || 0).toFixed(2)}`;

export function placedLabel(iso: string): string {
  return new Date(iso).toLocaleString("en-TT", {
    timeZone: "America/Port_of_Spain",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dateOnlyLabel(iso: string | null): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso ?? "—";
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-TT", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

/** Everything about one order, laid out for reading at a glance. */
export function OrderDetail({
  order,
  items,
  onOpenProfile,
}: {
  order: AdminOrder;
  items: AdminOrderItem[];
  onOpenProfile?: () => void;
}) {
  const wa = customerWaLink(
    order.phone,
    `Hi ${order.customer_name ?? "there"}, this is Cathy's Clean Green Classics about your order ${order.order_ref}.`,
  );
  const where =
    order.fulfillment === "Pickup"
      ? `Pickup at ${order.pickup_location || "—"}`
      : `Delivery to ${order.delivery_address || "—"}${order.delivery_zone ? ` (${order.delivery_zone})` : ""}`;
  const flags = [
    ["Allergies / dietary", order.allergy_info],
    ["Order notes", order.notes],
    ["Drop-off", order.drop_off_instructions],
    ["Your note", order.admin_note],
  ].filter(([, v]) => v && String(v).trim()) as [string, string][];

  return (
    <div className="grid gap-4 border-t border-border/60 pt-4 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-brown">
              <tr>
                <th className="py-1 pr-3">Qty</th>
                <th className="pr-3">Item</th>
                <th className="pr-3">Requests</th>
                <th className="pr-3 text-right">Price</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id} className="border-t border-border/50 align-top">
                  <td className="py-2 pr-3 font-bold text-leaf-deep">{i.quantity}×</td>
                  <td className="pr-3">
                    <div className="font-semibold text-leaf-deep">
                      {i.product_name}
                      {i.category === "christmas" && <span className="ml-2 rounded-full bg-[#A50F14] px-2 py-0.5 text-[11px] font-bold text-white">Christmas Lunch</span>}
                      {i.category === "treat" && <span className="ml-2 rounded-full bg-[#F2C94C] px-2 py-0.5 text-[11px] font-bold text-[#1B1712]">Christmas treat</span>}
                    </div>
                    <div className="text-xs text-brown">
                      {[i.protein, i.size].filter(Boolean).join(" · ")}
                    </div>
                  </td>
                  <td className="pr-3">
                    {i.excluded_ingredients && (
                      <div className="text-coral">No: {i.excluded_ingredients}</div>
                    )}
                    {i.item_instructions && <div className="text-brown">{i.item_instructions}</div>}
                    {!i.excluded_ingredients && !i.item_instructions && (
                      <span className="text-brown/60">—</span>
                    )}
                  </td>
                  <td className="pr-3 text-right whitespace-nowrap">{money(i.line_total)}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-2 text-brown">
                    No item details saved for this order.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {flags.length > 0 && (
          <dl className="grid gap-2 sm:grid-cols-2">
            {flags.map(([label, value]) => (
              <div
                key={label}
                className={`rounded-xl p-3 ${label.startsWith("Allerg") ? "bg-coral/10" : "bg-secondary/50"}`}
              >
                <dt className="text-xs font-bold uppercase tracking-wider text-brown">{label}</dt>
                <dd className="text-sm text-leaf-deep">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="space-y-3 text-sm">
        <div className="rounded-xl bg-secondary/40 p-3">
          <div className="font-bold text-leaf-deep">{order.customer_name || "Customer"}</div>
          <div className="text-brown">{order.phone || "No number"}</div>
          {order.email && <div className="break-all text-brown">{order.email}</div>}
          <div className="mt-2 flex flex-wrap gap-2">
            {onOpenProfile && (
              <button
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1 rounded-lg border border-leaf-deep px-2 py-1 font-semibold text-leaf-deep hover:bg-white"
              >
                <UserRound className="h-4 w-4" /> Profile
              </button>
            )}
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[#25D366] px-2 py-1 font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            )}
            {order.phone && (
              <a
                href={`tel:${order.phone}`}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 font-semibold text-leaf-deep"
              >
                <Phone className="h-4 w-4" /> Call
              </a>
            )}
            {order.email && (
              <a
                href={`mailto:${order.email}`}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 font-semibold text-leaf-deep"
              >
                <Mail className="h-4 w-4" /> Email
              </a>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-secondary/40 p-3 text-brown">
          <div className="font-semibold text-leaf-deep">
            For {dateOnlyLabel(order.required_fulfillment_date)}
          </div>
          <div>{where}</div>
          {order.fulfillment_window && <div>Time: {order.fulfillment_window}</div>}
          {order.recurring_frequency && order.recurring_frequency !== "none" && (
            <div>Repeats: {order.recurring_frequency}</div>
          )}
          <div className="mt-1 text-xs">Placed {placedLabel(order.created_at)}</div>
        </div>
        <div className="rounded-xl bg-secondary/40 p-3 text-brown">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{money(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery</span>
            <span>{money(order.delivery_fee)}</span>
          </div>
          {Number(order.discount_amount) > 0 && (
            <div className="flex justify-between">
              <span>Discount {order.discount_code ?? ""}</span>
              <span>−{money(order.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-leaf-deep">
            <span>Total</span>
            <span>{money(order.total)}</span>
          </div>
          <div className="mt-1">
            {order.payment_method || "Payment"} ·{" "}
            <span
              className={
                order.payment_received ? "font-semibold text-leaf-deep" : "font-semibold text-coral"
              }
            >
              {order.payment_received ? "Paid" : "Not paid yet"}
            </span>{" "}
            · {STATUS_LABEL[order.simple_status] ?? order.simple_status}
          </div>
        </div>
      </div>
    </div>
  );
}
