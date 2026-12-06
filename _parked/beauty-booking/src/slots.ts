import type { Tenant, Service } from "./tenant";
import { fromWall, hm, parseDate, toWall } from "./time";

export interface Busy { start: number; end: number } // UTC ms

/** Free start times (UTC ms) for a service on a local date. Pure: no I/O. */
export function freeSlots(t: Tenant, svc: Service, date: string, busy: Busy[], now: number): number[] {
  const p = parseDate(date);
  if (!p) return [];
  const [y, m, d] = p;
  const noon = fromWall(y, m, d, 12, 0, t.tz);
  const dow = toWall(noon, t.tz).dow;
  const hours = t.hours[dow];
  if (!hours) return [];
  if (noon > now + (t.horizonDays + 1) * 864e5) return [];

  const open = hm(hours[0]), close = hm(hours[1]);
  const len = svc.minutes, buf = t.bufferMinutes;
  const out: number[] = [];
  for (let s = open; s + len <= close; s += t.stepMinutes) {
    const start = fromWall(y, m, d, Math.floor(s / 60), s % 60, t.tz);
    const end = start + len * 60000;
    if (start < now + t.leadMinutes * 60000) continue;
    // visit + cleanup must not touch anything busy; busy items also carry their own buffer
    const clash = busy.some(b => start < b.end + buf * 60000 && end + buf * 60000 > b.start);
    if (!clash) out.push(start);
  }
  return out;
}
