// Wall-clock time in a named zone (Europe/Riga) <-> UTC, DST-safe, no libraries.

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short",
    });
    fmtCache.set(tz, f);
  }
  return f;
}

export interface Wall { y: number; m: number; d: number; hh: number; mm: number; dow: number }

const DOW: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** UTC instant -> wall clock in tz */
export function toWall(ms: number, tz: string): Wall {
  const p: Record<string, string> = {};
  for (const x of fmt(tz).formatToParts(new Date(ms))) p[x.type] = x.value;
  return { y: +p.year, m: +p.month, d: +p.day, hh: +p.hour, mm: +p.minute, dow: DOW[p.weekday] };
}

/** offset (ms) of tz at instant: wall - utc */
function offsetAt(ms: number, tz: string): number {
  const w = toWall(ms, tz);
  const asUtc = Date.UTC(w.y, w.m - 1, w.d, w.hh, w.mm);
  return asUtc - Math.floor(ms / 60000) * 60000;
}

/** wall clock in tz -> UTC ms. Non-existent times (spring gap) are shifted forward. */
export function fromWall(y: number, m: number, d: number, hh: number, mm: number, tz: string): number {
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let t = guess - offsetAt(guess, tz);
  t = guess - offsetAt(t, tz);
  return t;
}

/** "YYYY-MM-DD" -> [y,m,d], validated */
export function parseDate(s: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return [y, mo, d];
}

export function hm(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

export function pad(n: number) { return String(n).padStart(2, "0"); }

export function wallLabel(ms: number, tz: string): string {
  const w = toWall(ms, tz);
  return `${pad(w.d)}.${pad(w.m)}.${w.y} plkst. ${pad(w.hh)}:${pad(w.mm)}`;
}
