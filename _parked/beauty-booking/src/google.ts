// Google Calendar via a service account (the master shares her calendar with its e-mail).
import type { Busy } from "./slots";

interface SA { client_email: string; private_key: string }

const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === "string" ? new TextEncoder().encode(b) : new Uint8Array(b);
  let s = ""; for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

function pemToDer(pem: string): ArrayBuffer {
  const body = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const bin = atob(body); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

let cached: { token: string; exp: number } | null = null;

export async function accessToken(saJson: string, now = Date.now()): Promise<string> {
  if (cached && cached.exp - 60_000 > now) return cached.token;
  const sa: SA = JSON.parse(saJson);
  const iat = Math.floor(now / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email, scope: "https://www.googleapis.com/auth/calendar",
    aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600,
  }));
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${head}.${claim}`));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claim}.${b64url(sig)}` }),
  });
  if (!r.ok) throw new Error(`google token ${r.status}`);
  const j: any = await r.json();
  cached = { token: j.access_token, exp: now + j.expires_in * 1000 };
  return cached.token;
}

async function gfetch(sa: string, path: string, init: RequestInit = {}) {
  const r = await fetch(`https://www.googleapis.com/calendar/v3${path}`, {
    ...init, headers: { authorization: `Bearer ${await accessToken(sa)}`, "content-type": "application/json", ...(init.headers || {}) },
  });
  if (!r.ok && r.status !== 410 && r.status !== 404) throw new Error(`google ${path} ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}

export async function busyTimes(sa: string, calendarId: string, from: number, to: number): Promise<Busy[]> {
  const j: any = await gfetch(sa, "/freeBusy", {
    method: "POST",
    body: JSON.stringify({ timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString(), items: [{ id: calendarId }] }),
  });
  const cal = j?.calendars?.[calendarId];
  if (cal?.errors?.length) throw new Error(`calendar not shared: ${JSON.stringify(cal.errors)}`);
  return (cal?.busy || []).map((b: any) => ({ start: Date.parse(b.start), end: Date.parse(b.end) }));
}

export async function createEvent(sa: string, calendarId: string, e: { start: number; end: number; summary: string; description: string; bookingId: string }) {
  const j: any = await gfetch(sa, `/calendars/${encodeURIComponent(calendarId)}/events`, {
    method: "POST",
    body: JSON.stringify({
      summary: e.summary, description: e.description,
      start: { dateTime: new Date(e.start).toISOString() }, end: { dateTime: new Date(e.end).toISOString() },
      extendedProperties: { private: { bookingId: e.bookingId } },
    }),
  });
  return j?.id as string;
}

export async function deleteEvent(sa: string, calendarId: string, eventId: string) {
  await gfetch(sa, `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, { method: "DELETE" });
}
