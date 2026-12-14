export const SUBMIT_TIMEOUT_MS = 25_000;

export async function withOrderTimeout<T>(promise: Promise<T>, ms = SUBMIT_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("We could not confirm your order within 25 seconds. Please try again or send it on WhatsApp. Retrying will not create a duplicate order.")), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** `treats` is the number of Christmas treats: they have no minimum but make a basket orderable on their own. */
export function deliveryMinimumsMet(fulfillment: string, food: number, drinks: number, treats = 0): boolean {
  return (food > 0 || drinks > 0 || treats > 0) && (fulfillment === "Pickup" || ((food === 0 || food >= 5) && (drinks === 0 || drinks >= 6)));
}

export function isOverduePending(order: { simple_status: string; required_fulfillment_date: string | null }, today: string): boolean {
  return order.simple_status === "pending" && Boolean(order.required_fulfillment_date && order.required_fulfillment_date < today);
}

export function isNewOrder(createdAt: string, now = Date.now()): boolean {
  const age = now - new Date(createdAt).getTime();
  return age >= 0 && age < 24 * 60 * 60 * 1000;
}