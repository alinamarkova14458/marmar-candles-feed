import { tenantFor, type Tenant } from "./tenant";
import { freeSlots, type Busy } from "./slots";
import { fromWall, parseDate } from "./time";
import { busyTimes, createEvent, deleteEvent } from "./google";
import { checkoutSession, refund, verifyWebhook } from "./stripe";
import { send, confirmMail, masterMail, cancelMail, reminderMail, type B } from "./mail";
import { TENANTS } from "./tenant";

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  GOOGLE_SA_JSON?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  LEAD_TO?: string; // where applications from masters go
}

const HOLD_MIN = 31; // Stripe Checkout needs >= 30 min until expiry
const ACTIVE = `(status = 'confirmed' OR (status = 'hold' AND hold_until > ?))`;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const rnd = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, "0")).join("");

async function busyFor(env: Env, t: Tenant, from: number, to: number, now: number): Promise<Busy[]> {
  const db = await env.DB.prepare(`SELECT start_ms, end_ms FROM bookings WHERE tenant = ? AND ${ACTIVE} AND start_ms < ? AND end_ms > ?`)
    .bind(t.id, now, to, from).all<{ start_ms: number; end_ms: number }>();
  const own = (db.results || []).map(r => ({ start: r.start_ms, end: r.end_ms }));
  const cal = env.GOOGLE_SA_JSON ? await busyTimes(env.GOOGLE_SA_JSON, t.calendarId, from, to) : [];
  return [...own, ...cal];
}

function dayRange(t: Tenant, date: string): [number, number] | null {
  const p = parseDate(date);
  if (!p) return null;
  const [y, m, d] = p;
  return [fromWall(y, m, d, 0, 0, t.tz), fromWall(y, m, d, 23, 59, t.tz)];
}

const rowToB = (r: any): B => ({ id: r.id, start: r.start_ms, end: r.end_ms, name: r.name, phone: r.phone, email: r.email, service: r.service_name, token: r.token, deposit: r.deposit });

/** Move a hold to confirmed, put it in the calendar, send mails. Idempotent. */
async function confirm(env: Env, t: Tenant, id: string, paymentIntent: string | null, base: string) {
  const upd = await env.DB.prepare(`UPDATE bookings SET status = 'confirmed', payment_intent = COALESCE(?, payment_intent) WHERE id = ? AND tenant = ? AND status IN ('hold','expired')`)
    .bind(paymentIntent, id, t.id).run();
  if (!upd.meta.changes) return; // already handled (webhook retries)
  const r = await env.DB.prepare(`SELECT * FROM bookings WHERE id = ?`).bind(id).first();
  const b = rowToB(r);
  if (env.GOOGLE_SA_JSON) {
    try {
      const ev = await createEvent(env.GOOGLE_SA_JSON, t.calendarId, {
        start: b.start, end: b.end, bookingId: b.id,
        summary: `${b.service} — ${b.name}`,
        description: `Tālr.: ${b.phone}\nE-pasts: ${b.email}${b.deposit ? `\nDepozīts: ${b.deposit} € samaksāts` : ""}`,
      });
      await env.DB.prepare(`UPDATE bookings SET event_id = ? WHERE id = ?`).bind(ev, id).run();
    } catch (e) { console.error("calendar insert failed", e); }
  }
  await send(env, confirmMail(t, b, base));
  await send(env, masterMail(t, b, "jauns"));
}

const digits = (s: string) => s.replace(/\D/g, "").slice(-8); // LV numbers: last 8 digits, ignores +371 and spaces

/** Client already visited (confirmed booking in the past) — by e-mail or phone. */
async function isReturning(env: Env, t: Tenant, phone: string, email: string, now: number) {
  const rows = await env.DB.prepare(`SELECT phone, email FROM bookings WHERE tenant = ? AND status = 'confirmed' AND end_ms < ? AND (lower(email) = lower(?) OR phone LIKE ?)`)
    .bind(t.id, now, email, `%${digits(phone).slice(-4)}`).all<{ phone: string; email: string }>();
  return (rows.results || []).some(r => r.email.toLowerCase() === email.toLowerCase() || digits(r.phone) === digits(phone));
}

async function book(req: Request, env: Env, t: Tenant, base: string, now: number) {
  const body: any = await req.json().catch(() => ({}));
  const svc = t.services.find(s => s.id === body.service);
  const name = String(body.name || "").trim().slice(0, 80);
  const phone = String(body.phone || "").trim().slice(0, 30);
  const email = String(body.email || "").trim().slice(0, 120);
  const date = String(body.date || ""), start = Number(body.start);
  if (!svc || !name || !/^[+\d\s()-]{6,30}$/.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return json({ error: "Lūdzu, aizpildiet vārdu, tālruni un e-pastu." }, 400);
  const range = dayRange(t, date);
  if (!range) return json({ error: "Nepareizs datums." }, 400);
  const busy = await busyFor(env, t, range[0], range[1], now);
  if (!freeSlots(t, svc, date, busy, now).includes(start)) return json({ error: "Šis laiks diemžēl jau ir aizņemts. Izvēlieties citu." }, 409);

  const id = crypto.randomUUID(), token = rnd(), end = start + svc.minutes * 60000;
  const buf = t.bufferMinutes * 60000;
  const returning = t.depositNewOnly ? await isReturning(env, t, phone, email, now) : false;
  const paid = t.deposit > 0 && !!env.STRIPE_SECRET_KEY && !returning;
  const holdUntil = now + HOLD_MIN * 60000;
  // Atomic: insert only if no active booking overlaps (protects against two people paying for one slot).
  const ins = await env.DB.prepare(
    `INSERT INTO bookings (id, tenant, service, service_name, start_ms, end_ms, name, phone, email, deposit, status, hold_until, token, created_ms)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'hold', ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE tenant = ? AND ${ACTIVE} AND start_ms < ? AND end_ms > ?)`)
    .bind(id, t.id, svc.id, svc.name, start, end, name, phone, email, paid ? t.deposit : 0, holdUntil, token, now,
      t.id, now, end + buf, start - buf).run();
  if (!ins.meta.changes) return json({ error: "Šis laiks tikko tika aizņemts. Izvēlieties citu." }, 409);

  if (!paid) { await confirm(env, t, id, null, base); return json({ ok: true, redirect: `${base}/paldies.html?t=${token}` }); }

  try {
    const cs = await checkoutSession(env.STRIPE_SECRET_KEY!, {
      account: t.stripeAccount, amountEur: t.deposit, bookingId: id, email,
      title: `Depozīts: ${svc.name}`,
      successUrl: `${base}/paldies.html?t=${token}`, cancelUrl: `${base}/demo/#pieraksts`, expiresAt: holdUntil,
    });
    await env.DB.prepare(`UPDATE bookings SET stripe_session = ? WHERE id = ?`).bind(cs.id, id).run();
    return json({ ok: true, redirect: cs.url });
  } catch (e) {
    await env.DB.prepare(`UPDATE bookings SET status = 'expired' WHERE id = ?`).bind(id).run();
    console.error(e);
    return json({ error: "Maksājumu neizdevās sākt. Mēģiniet vēlreiz." }, 502);
  }
}

async function webhook(req: Request, env: Env, base: string) {
  const raw = await req.text();
  if (!env.STRIPE_WEBHOOK_SECRET || !(await verifyWebhook(raw, req.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET)))
    return new Response("bad signature", { status: 400 });
  const ev = JSON.parse(raw);
  const obj = ev.data?.object || {};
  const id = obj.metadata?.bookingId;
  if (!id) return new Response("ok");
  const row: any = await env.DB.prepare(`SELECT tenant FROM bookings WHERE id = ?`).bind(id).first();
  const t = TENANTS.find(x => x.id === row?.tenant);
  if (!t) return new Response("ok");
  if (ev.type === "checkout.session.completed" && obj.payment_status === "paid") await confirm(env, t, id, obj.payment_intent, base);
  if (ev.type === "checkout.session.expired") await env.DB.prepare(`UPDATE bookings SET status = 'expired' WHERE id = ? AND status = 'hold'`).bind(id).run();
  return new Response("ok");
}

async function bookingInfo(env: Env, t: Tenant, token: string, now: number) {
  const r: any = await env.DB.prepare(`SELECT * FROM bookings WHERE token = ? AND tenant = ?`).bind(token, t.id).first();
  if (!r) return null;
  return { r, refundable: r.start_ms - now >= t.cancelHours * 3600_000 };
}

async function cancel(req: Request, env: Env, t: Tenant, now: number) {
  const body: any = await req.json().catch(() => ({}));
  const info = await bookingInfo(env, t, String(body.t || ""), now);
  if (!info || info.r.status !== "confirmed") return json({ error: "Pieraksts nav atrasts vai jau atcelts." }, 404);
  if (info.r.start_ms < now) return json({ error: "Vizīte jau ir pagājusi." }, 400);
  const upd = await env.DB.prepare(`UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'`).bind(info.r.id).run();
  if (!upd.meta.changes) return json({ error: "Pieraksts jau atcelts." }, 409);
  let refunded = false;
  if (info.refundable && info.r.payment_intent && env.STRIPE_SECRET_KEY) {
    try { await refund(env.STRIPE_SECRET_KEY, info.r.payment_intent, t.stripeAccount); refunded = true; }
    catch (e) { console.error("refund failed", e); }
    await env.DB.prepare(`UPDATE bookings SET refunded = ? WHERE id = ?`).bind(refunded ? 1 : 0, info.r.id).run();
  }
  if (info.r.event_id && env.GOOGLE_SA_JSON) await deleteEvent(env.GOOGLE_SA_JSON, t.calendarId, info.r.event_id).catch(e => console.error(e));
  const b = rowToB(info.r);
  await send(env, cancelMail(t, b, refunded));
  await send(env, masterMail(t, b, "atcelts"));
  return json({ ok: true, refunded });
}

async function lead(req: Request, env: Env, now: number) {
  const b: any = await req.json().catch(() => ({}));
  if (b.website) return json({ ok: true }); // honeypot: bots fill hidden field
  const f = (k: string, n = 200) => String(b[k] ?? "").trim().slice(0, n);
  const L = { name: f("name", 80), contact: f("contact", 120), instagram: f("instagram", 80), specialty: f("specialty", 80),
    area: f("area", 80), lang: f("lang", 10), noshows: f("noshows", 20), message: f("message", 1000) };
  if (!L.name || L.contact.length < 5) return json({ error: "name/contact" }, 400);
  await env.DB.prepare(`INSERT INTO leads (id, created_ms, name, contact, instagram, specialty, area, lang, noshows, message) VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .bind(crypto.randomUUID(), now, L.name, L.contact, L.instagram, L.specialty, L.area, L.lang, L.noshows, L.message).run();
  if (env.LEAD_TO) await send(env, { to: env.LEAD_TO, subject: `Jauns pieteikums: ${L.name} (${L.specialty || "meistare"})`,
    text: Object.entries(L).map(([k, v]) => `${k}: ${v}`).join("\n") });
  else console.log("[lead]", L);
  return json({ ok: true });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (url.pathname === "/api/lead" && req.method === "POST") {
      try { return await lead(req, env, Date.now()); } catch (e) { console.error(e); return json({ error: "server" }, 500); }
    }
    const t = tenantFor(url.host);
    if (!t) return json({ error: "unknown site" }, 404);
    const base = url.origin, now = Date.now();
    try {
      if (url.pathname === "/api/config" && req.method === "GET")
        return json({ name: t.name, deposit: env.STRIPE_SECRET_KEY ? t.deposit : 0, depositNewOnly: !!t.depositNewOnly, cancelHours: t.cancelHours, hours: t.hours, horizonDays: t.horizonDays, tz: t.tz,
          services: t.services, demo: !env.STRIPE_SECRET_KEY });
      if (url.pathname === "/api/slots" && req.method === "GET") {
        const svc = t.services.find(s => s.id === url.searchParams.get("service"));
        const date = url.searchParams.get("date") || "";
        const range = dayRange(t, date);
        if (!svc || !range) return json({ error: "bad request" }, 400);
        const busy = await busyFor(env, t, range[0], range[1], now);
        return json({ slots: freeSlots(t, svc, date, busy, now) });
      }
      if (url.pathname === "/api/book" && req.method === "POST") return book(req, env, t, base, now);
      if (url.pathname === "/api/stripe-webhook" && req.method === "POST") return webhook(req, env, base);
      if (url.pathname === "/api/booking" && req.method === "GET") {
        const info = await bookingInfo(env, t, url.searchParams.get("t") || "", now);
        if (!info) return json({ error: "not found" }, 404);
        const r = info.r;
        return json({ status: r.status, service: r.service_name, start: r.start_ms, deposit: r.deposit, refundable: info.refundable, cancelHours: t.cancelHours, tz: t.tz });
      }
      if (url.pathname === "/api/cancel" && req.method === "POST") return cancel(req, env, t, now);
      return json({ error: "not found" }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: "Kļūda serverī. Mēģiniet vēlreiz vai zvaniet." }, 500);
    }
  },

  // Every 30 min: expire stale holds, send reminders ~24 h ahead.
  async scheduled(_c: ScheduledController, env: Env): Promise<void> {
    const now = Date.now();
    await env.DB.prepare(`UPDATE bookings SET status = 'expired' WHERE status = 'hold' AND hold_until <= ?`).bind(now).run();
    const due = await env.DB.prepare(`SELECT * FROM bookings WHERE status = 'confirmed' AND reminded = 0 AND start_ms BETWEEN ? AND ?`)
      .bind(now + 20 * 3600_000, now + 26 * 3600_000).all();
    for (const r of due.results || []) {
      const t = TENANTS.find(x => x.id === (r as any).tenant);
      if (!t) continue;
      const upd = await env.DB.prepare(`UPDATE bookings SET reminded = 1 WHERE id = ? AND reminded = 0`).bind((r as any).id).run();
      if (upd.meta.changes) await send(env, reminderMail(t, rowToB(r), `https://${t.hosts.find(h => h.includes(".")) || t.hosts[0]}`));
    }
  },
};
