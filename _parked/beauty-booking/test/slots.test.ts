import { describe, it, expect } from "vitest";
import { fromWall, toWall, parseDate } from "../src/time";
import { freeSlots } from "../src/slots";
import { TENANTS } from "../src/tenant";

const T = TENANTS[0];
const mani = T.services[0]; // 90 min
const riga = (y: number, m: number, d: number, h: number, mi = 0) => fromWall(y, m, d, h, mi, "Europe/Riga");
const label = (ms: number) => { const w = toWall(ms, "Europe/Riga"); return `${w.hh}:${String(w.mm).padStart(2, "0")}`; };
const LONG_AGO = Date.UTC(2026, 11, 1); // 1.12.2026, well before test dates

describe("time", () => {
  it("winter is UTC+2, summer UTC+3", () => {
    expect(riga(2026, 12, 8, 10)).toBe(Date.UTC(2026, 11, 8, 8));
    expect(riga(2027, 7, 1, 10)).toBe(Date.UTC(2027, 6, 1, 7));
  });
  it("DST spring forward day (28.03.2027) keeps wall times", () => {
    expect(label(riga(2027, 3, 28, 10))).toBe("10:00");
    expect(riga(2027, 3, 28, 10)).toBe(Date.UTC(2027, 2, 28, 7));
  });
  it("DST fall back day (31.10.2027)", () => {
    expect(riga(2027, 10, 31, 10)).toBe(Date.UTC(2027, 9, 31, 8));
  });
  it("rejects bad dates", () => {
    expect(parseDate("2026-02-30")).toBeNull();
    expect(parseDate("2026-2-3")).toBeNull();
    expect(parseDate("2026-12-08")).toEqual([2026, 12, 8]);
  });
});

describe("freeSlots", () => {
  it("Tuesday 10–19, 90 min, 30 min step => last start 17:30", () => {
    const s = freeSlots(T, mani, "2026-12-08", [], LONG_AGO).map(label);
    expect(s[0]).toBe("10:00");
    expect(s.at(-1)).toBe("17:30");
    expect(s).toHaveLength(16);
  });
  it("closed on Sunday and Monday", () => {
    expect(freeSlots(T, mani, "2026-12-06", [], LONG_AGO)).toEqual([]);
    expect(freeSlots(T, mani, "2026-12-07", [], LONG_AGO)).toEqual([]);
  });
  it("busy 13:00–14:30 blocks overlapping starts incl. 15 min buffer", () => {
    const busy = [{ start: riga(2026, 12, 8, 13), end: riga(2026, 12, 8, 14, 30) }];
    const s = freeSlots(T, mani, "2026-12-08", busy, LONG_AGO).map(label);
    expect(s).toContain("11:00");      // 11:00–12:30 +15 = 12:45 < 13:00
    expect(s).not.toContain("11:30");  // 11:30–13:00 +15 touches 13:00
    expect(s).not.toContain("14:30");  // needs 15 min after previous
    expect(s).toContain("15:00");
  });
  it("respects lead time from now", () => {
    const now = riga(2026, 12, 8, 11);
    const s = freeSlots(T, mani, "2026-12-08", [], now).map(label);
    expect(s[0]).toBe("13:00");
  });
  it("nothing beyond horizon", () => {
    expect(freeSlots(T, mani, "2027-06-01", [], riga(2026, 12, 8, 9))).toEqual([]);
  });
  it("works on DST day", () => {
    const s = freeSlots(T, mani, "2027-03-30", [], Date.UTC(2027, 2, 20)).map(label);
    expect(s[0]).toBe("10:00");
  });
});
