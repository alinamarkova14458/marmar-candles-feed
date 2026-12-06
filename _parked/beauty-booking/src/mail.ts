// E-mail via Resend (free tier). Without RESEND_API_KEY, mails are only logged (dev mode).
import type { Tenant } from "./tenant";
import { wallLabel } from "./time";

export interface Mail { to: string; subject: string; text: string; ics?: string }

export async function send(env: { RESEND_API_KEY?: string; MAIL_FROM?: string }, m: Mail) {
  if (!env.RESEND_API_KEY) { console.log("[mail:dev]", m.to, m.subject, "\n" + m.text); return; }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.MAIL_FROM || "Pieraksts <onboarding@resend.dev>", to: [m.to], subject: m.subject, text: m.text,
      attachments: m.ics ? [{ filename: "pieraksts.ics", content: btoa(unescape(encodeURIComponent(m.ics))) }] : undefined,
    }),
  });
  if (!r.ok) console.error("mail failed", r.status, await r.text());
}

export interface B { id: string; start: number; end: number; name: string; phone: string; email: string; service: string; token: string; deposit: number }

const icsDate = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsEsc = (s: string) => s.replace(/[\\;,]/g, c => "\\" + c).replace(/\n/g, "\\n");

export function ics(t: Tenant, b: B): string {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//beauty-booking//LV", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${b.id}@beauty-booking`, `DTSTAMP:${icsDate(Date.now())}`, `DTSTART:${icsDate(b.start)}`, `DTEND:${icsDate(b.end)}`,
    `SUMMARY:${icsEsc(`${b.service} — ${t.name}`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

export function confirmMail(t: Tenant, b: B, base: string): Mail {
  return {
    to: b.email, subject: `Pieraksts apstiprināts: ${wallLabel(b.start, t.tz)}`, ics: ics(t, b),
    text: `Labdien, ${b.name}!

Jūsu pieraksts ir apstiprināts.
${b.service}
${wallLabel(b.start, t.tz)}
${b.deposit ? `Depozīts ${b.deposit} € saņemts, to ieskaitīsim pakalpojuma cenā.\n` : ""}
Atcelt vai pārcelt bez maksas var līdz ${t.cancelHours} h pirms vizītes:
${base}/atcelt.html?t=${b.token}

${t.name}`,
  };
}

export function reminderMail(t: Tenant, b: B, base: string): Mail {
  return {
    to: b.email, subject: `Atgādinājums: rīt ${wallLabel(b.start, t.tz)}`,
    text: `Labdien, ${b.name}!

Gaidīšu jūs ${wallLabel(b.start, t.tz)} — ${b.service}.
Ja plāni mainījušies: ${base}/atcelt.html?t=${b.token}

${t.name}`,
  };
}

export function masterMail(t: Tenant, b: B, what: "jauns" | "atcelts"): Mail {
  return {
    to: t.email, subject: `${what === "jauns" ? "Jauns pieraksts" : "Pieraksts atcelts"}: ${wallLabel(b.start, t.tz)}`,
    text: `${b.service}\n${wallLabel(b.start, t.tz)}\n${b.name}, ${b.phone}, ${b.email}`,
  };
}

export function cancelMail(t: Tenant, b: B, refunded: boolean): Mail {
  return {
    to: b.email, subject: "Pieraksts atcelts",
    text: `Labdien, ${b.name}!

Jūsu pieraksts ${wallLabel(b.start, t.tz)} ir atcelts.
${b.deposit ? (refunded ? `Depozīts ${b.deposit} € tiks atgriezts 5–10 dienu laikā.` : `Atcelts vēlāk nekā ${t.cancelHours} h pirms vizītes, tāpēc depozīts netiek atgriezts.`) : ""}

${t.name}`,
  };
}
