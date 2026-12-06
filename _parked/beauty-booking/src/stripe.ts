// Minimal Stripe REST client (no SDK). With stripeAccount set, charges go directly to the master's Connect account.

function form(obj: Record<string, unknown>, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}

async function call(key: string, path: string, body: Record<string, unknown>, account?: string, idem?: string) {
  const h: Record<string, string> = { authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" };
  if (account) h["Stripe-Account"] = account;
  if (idem) h["Idempotency-Key"] = idem;
  const r = await fetch(`https://api.stripe.com/v1${path}`, { method: "POST", headers: h, body: form(body) });
  const j: any = await r.json();
  if (!r.ok) throw new Error(`stripe ${path}: ${j?.error?.message || r.status}`);
  return j;
}

export async function checkoutSession(key: string, o: {
  account?: string; amountEur: number; title: string; bookingId: string; email?: string;
  successUrl: string; cancelUrl: string; expiresAt: number;
}) {
  return call(key, "/checkout/sessions", {
    mode: "payment",
    line_items: { 0: { quantity: 1, price_data: { currency: "eur", unit_amount: Math.round(o.amountEur * 100), product_data: { name: o.title } } } },
    client_reference_id: o.bookingId,
    metadata: { bookingId: o.bookingId },
    payment_intent_data: { metadata: { bookingId: o.bookingId } },
    customer_email: o.email,
    success_url: o.successUrl, cancel_url: o.cancelUrl,
    expires_at: Math.floor(o.expiresAt / 1000),
    locale: "lv",
  }, o.account, `cs-${o.bookingId}`);
}

export async function refund(key: string, paymentIntent: string, account?: string) {
  return call(key, "/refunds", { payment_intent: paymentIntent }, account, `rf-${paymentIntent}`);
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

/** Verify Stripe-Signature header (t=...,v1=...) against raw body. */
export async function verifyWebhook(raw: string, header: string | null, secret: string, now = Date.now(), toleranceSec = 300): Promise<boolean> {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map(p => p.split("=", 2)).filter(p => p.length === 2)) as Record<string, string>;
  const v1s = header.split(",").filter(p => p.startsWith("v1=")).map(p => p.slice(3));
  const t = Number(parts.t);
  if (!t || !v1s.length || Math.abs(now / 1000 - t) > toleranceSec) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  return v1s.some(v => timingSafeEq(v, sig));
}

function timingSafeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
