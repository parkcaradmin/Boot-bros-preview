import { describe, expect, it } from "vitest";
import { resolveSessionSecret } from "@/lib/auth";
import { assertSameOriginWrite, clientKey } from "@/lib/http";
import { newReceiptCode } from "@/lib/ids";
import { containsRawCardData, createPaymentIntent, evaluateServerPaymentToken, sandboxPaymentsAllowed } from "@/lib/payments";
import { shouldSeedDevOperators } from "@/lib/seed";
import { tokenizeSandboxCard } from "@/lib/tokenize";
import { freshDb } from "./helpers";

describe("security hardening", () => {
  it("issues receipt codes with at least 12 random hex characters", () => {
    const code = newReceiptCode();
    expect(code).toMatch(/^BB-[A-F0-9]{24}$/);
    expect(newReceiptCode()).not.toBe(code);
  });

  it("tokenizes sandbox cards without putting the PAN in the payment token", () => {
    const tokenized = tokenizeSandboxCard({
      cardNumber: "4242424242424242",
      expiry: "12/28",
      cvc: "424",
    });
    expect(tokenized.cardLast4).toBe("4242");
    expect(tokenized.paymentToken).not.toContain("4242424242424242");
  });

  it("rejects raw PAN or CVV fields on the payment payload", () => {
    expect(containsRawCardData({ cardNumber: "4242424242424242" })).toBe(true);
    expect(containsRawCardData({ cvc: "424" })).toBe(true);
    expect(containsRawCardData({ paymentToken: "bbpi_abcd", cardLast4: "4242" })).toBe(false);
  });

  it("rejects client-minted sandbox tokens and production sandbox approval without the flag", async () => {
    await freshDb();
    const minted = tokenizeSandboxCard({ cardNumber: "4242424242424242", expiry: "12/28", cvc: "424" });
    const rejected = await evaluateServerPaymentToken(minted.paymentToken, minted.cardLast4, "BB-BOOT78");
    expect(rejected.approved).toBe(false);

    const issued = await createPaymentIntent("BB-BOOT78");
    const previous = process.env.BOOTBROS_ALLOW_SANDBOX_PAYMENTS;
    process.env.BOOTBROS_ALLOW_SANDBOX_PAYMENTS = "false";
    const blocked = await evaluateServerPaymentToken(issued, "4242", "BB-BOOT78");
    expect(blocked.approved).toBe(false);
    if (previous === undefined) delete process.env.BOOTBROS_ALLOW_SANDBOX_PAYMENTS;
    else process.env.BOOTBROS_ALLOW_SANDBOX_PAYMENTS = previous;

    expect(sandboxPaymentsAllowed({ NODE_ENV: "production" })).toBe(false);
    expect(sandboxPaymentsAllowed({ NODE_ENV: "production", BOOTBROS_ALLOW_SANDBOX_PAYMENTS: "true" })).toBe(true);
    expect(sandboxPaymentsAllowed({ NODE_ENV: "production", CURSOR_APP_ID: "boot-bros" })).toBe(true);
    expect(
      sandboxPaymentsAllowed({
        NODE_ENV: "production",
        CURSOR_APP_ID: "boot-bros",
        BOOTBROS_ALLOW_SANDBOX_PAYMENTS: "false",
      }),
    ).toBe(false);
    expect(sandboxPaymentsAllowed({ NODE_ENV: "test" })).toBe(true);
  });

  it("requires a stable production session secret", () => {
    expect(() => resolveSessionSecret({ NODE_ENV: "production" })).toThrow(/SESSION_SECRET/);
    expect(resolveSessionSecret({ NODE_ENV: "production" }, "persisted-production-secret")).toBe(
      "persisted-production-secret",
    );
    expect(resolveSessionSecret({ NODE_ENV: "production", SESSION_SECRET: "from-env" })).toBe("from-env");
  });

  it("rejects cross-site writes and mismatched origins", () => {
    expect(() =>
      assertSameOriginWrite(
        new Request("http://127.0.0.1:3000/api/properties", {
          method: "POST",
          headers: { "sec-fetch-site": "cross-site" },
        }),
      ),
    ).toThrow(/Cross-site/);
    expect(() =>
      assertSameOriginWrite(
        new Request("http://127.0.0.1:3000/api/properties", {
          method: "POST",
          headers: { origin: "https://evil.example" },
        }),
      ),
    ).toThrow(/Boot Bros/);
    expect(() =>
      assertSameOriginWrite(
        new Request("http://127.0.0.1:3000/api/properties", {
          method: "POST",
          headers: { origin: "http://127.0.0.1:3000" },
        }),
      ),
    ).not.toThrow();
  });

  it("ignores a spoofed forwarded-for header unless a trusted proxy is configured", () => {
    const request = new Request("http://127.0.0.1:3000/api/lookup", {
      headers: { "x-forwarded-for": "203.0.113.9, 198.51.100.4" },
    });
    expect(clientKey(request)).toBe("local");
  });

  it("never seeds demo operators in production", () => {
    expect(shouldSeedDevOperators({ BOOTBROS_DEV_SEED: "1", NODE_ENV: "production" })).toBe(false);
  });
});
