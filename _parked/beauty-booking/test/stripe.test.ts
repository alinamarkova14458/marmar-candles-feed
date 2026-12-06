import { describe, it, expect } from "vitest";
import { verifyWebhook } from "../src/stripe";
import { createHmac } from "node:crypto";

const secret = "whsec_test", body = '{"id":"evt_1"}';
const sign = (t: number, b = body, s = secret) => `t=${t},v1=${createHmac("sha256", s).update(`${t}.${b}`).digest("hex")}`;

describe("verifyWebhook", () => {
  const now = 1_800_000_000_000, t = now / 1000;
  it("accepts a valid signature", async () => expect(await verifyWebhook(body, sign(t), secret, now)).toBe(true));
  it("rejects a tampered body", async () => expect(await verifyWebhook('{"id":"evt_2"}', sign(t), secret, now)).toBe(false));
  it("rejects a wrong secret", async () => expect(await verifyWebhook(body, sign(t, body, "x"), secret, now)).toBe(false));
  it("rejects an old timestamp (replay)", async () => expect(await verifyWebhook(body, sign(t - 600), secret, now)).toBe(false));
  it("rejects missing header", async () => expect(await verifyWebhook(body, null, secret, now)).toBe(false));
});
