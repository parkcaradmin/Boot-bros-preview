import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import {
  collectOnSiteAndRelease,
  dispatchPayOnSite,
  lookupImmobilization,
  payOnlineAndDispatch,
} from "@/lib/records";
import { remainingSlaMs } from "@/lib/sla";
import { createPaymentIntent } from "@/lib/payments";
import { registerDriver } from "@/lib/drivers";
import { tokenizeSandboxCard } from "@/lib/tokenize";
import { freshDb } from "./helpers";

async function testDriver() {
  return registerDriver({
    name: "Demo Driver",
    email: "driver@example.com",
    password: "driver-pass-1",
  });
}

async function sandboxPayment(cardNumber: string, reference: string) {
  const tokenized = tokenizeSandboxCard({ cardNumber, expiry: "12/28", cvc: "424" });
  return {
    paymentToken: await createPaymentIntent(reference),
    cardLast4: tokenized.cardLast4,
    cardBin: tokenized.cardBin,
  };
}

describe("both Broward release paths", () => {
  beforeEach(async () => {
    await freshDb();
  });

  it("pays online with sandbox 4242, dispatches a tech, and starts the 60-minute SLA", async () => {
    const tokenized = await sandboxPayment("4242424242424242", "BB-BOOT78");
    const driver = await testDriver();
    const result = await payOnlineAndDispatch({
      reference: "BB-BOOT78",
      paymentToken: tokenized.paymentToken,
      cardLast4: tokenized.cardLast4,
      cardBin: tokenized.cardBin,
      cardName: "Demo Driver",
      idempotencyKey: "online-boot78-1",
      driverId: driver.id,
    });
    expect(result.paymentStatus).toBe("SUCCEEDED");
    expect(result.record.status).toBe("DISPATCHED");
    expect(result.record.paymentStatus).toBe("PAID_ONLINE");
    expect(result.record.releasePath).toBe("ONLINE");
    expect(result.record.feeCents).toBe(7800);
    expect(result.record.surchargeCents).toBe(234);
    expect(result.record.feeCents + result.record.surchargeCents).toBe(8034);
    const onlinePayment = await sql<{ amount_cents: number; surcharge_cents: number }>(
      "select amount_cents, surcharge_cents from payments where idempotency_key = $1",
      ["online-boot78-1"],
    );
    expect(Number(onlinePayment[0]?.amount_cents)).toBe(7800);
    expect(Number(onlinePayment[0]?.surcharge_cents)).toBe(234);
    expect(result.record.technicianName).toBeTruthy();
    expect(result.record.receiptCode).toMatch(/^BB-[A-F0-9]{24}$/);
    expect(result.record.slaDeadline).toBeTruthy();
    const remaining = remainingSlaMs(new Date(result.record.slaDeadline!));
    expect(remaining).toBeGreaterThan(50 * 60_000);
    expect(remaining).toBeLessThanOrEqual(60 * 60_000);

    const replay = await payOnlineAndDispatch({
      reference: "BB-BOOT78",
      paymentToken: tokenized.paymentToken,
      cardLast4: tokenized.cardLast4,
      cardBin: tokenized.cardBin,
      cardName: "Demo Driver",
      idempotencyKey: "online-boot78-1",
      driverId: driver.id,
    });
    expect(replay.paymentStatus).toBe("SUCCEEDED");
    const payments = await sql<{ n: string | number }>(
      "select count(*) as n from payments where idempotency_key = $1",
      ["online-boot78-1"],
    );
    expect(Number(payments[0]?.n)).toBe(1);
  });

  it("declines sandbox card 0002 without dispatching", async () => {
    const tokenized = await sandboxPayment("4000000000000002", "BB-BOOT78");
    const driver = await testDriver();
    const result = await payOnlineAndDispatch({
      reference: "BB-BOOT78",
      paymentToken: tokenized.paymentToken,
      cardLast4: tokenized.cardLast4,
      cardBin: tokenized.cardBin,
      cardName: "Demo Driver",
      idempotencyKey: "online-boot78-decline",
      driverId: driver.id,
    });
    expect(result.paymentStatus).toBe("DECLINED");
    expect(result.record.status).toBe("BOOTED");
    expect(result.record.paymentStatus).toBe("UNPAID");
  });

  it("dispatches a technician for on-site payment with no upfront charge", async () => {
    const record = await dispatchPayOnSite("BB-MIA404");
    expect(record.status).toBe("DISPATCHED");
    expect(record.releasePath).toBe("ON_SITE");
    expect(record.paymentStatus).toBe("UNPAID");
    expect(record.feeCents).toBe(7800);
    expect(record.surchargeCents).toBe(0);
    expect(record.technicianName).toBeTruthy();
    expect(record.receiptCode).toBeNull();

    const released = await collectOnSiteAndRelease("BB-MIA404", "CASH_ON_SITE", "collect-mia404-cash");
    expect(released.status).toBe("RELEASED");
    expect(released.paymentStatus).toBe("PAID_ON_SITE");
    expect(released.feeCents).toBe(7800);
    expect(released.surchargeCents).toBe(0);
    expect(released.feeCents + released.surchargeCents).toBe(7800);
    expect(released.receiptCode).toBeTruthy();
    expect(released.physicalReceiptIssued).toBe(true);
    expect(released.physicalReceiptNumber).toMatch(/^PR-[A-F0-9]{16}$/);
    const again = await lookupImmobilization("MIA404");
    expect(again?.status).toBe("RELEASED");
  });

  it("charges the 3% card fee for on-site card collection", async () => {
    await dispatchPayOnSite("BB-FTL911");
    const released = await collectOnSiteAndRelease("BB-FTL911", "CARD_ON_SITE", "collect-ftl911-card", "424242");
    expect(released.status).toBe("RELEASED");
    expect(released.feeCents).toBe(7800);
    expect(released.surchargeCents).toBe(234);
    expect(released.feeCents + released.surchargeCents).toBe(8034);
    expect(released.paymentFunding).toBe("CREDIT");

    await dispatchPayOnSite("BB-MIA404");
    const debit = await collectOnSiteAndRelease("BB-MIA404", "CARD_ON_SITE", "collect-mia404-debit", "400005");
    expect(debit.surchargeCents).toBe(0);
    expect(debit.feeCents + debit.surchargeCents).toBe(7800);
    expect(debit.paymentFunding).toBe("DEBIT");
    expect(debit.vehicleMake).toBe("Honda");
    expect(debit.immobilizationReason).toMatch(/reserved/i);
  });

  it("charges $78.00 for an online debit card and keeps the credit fee off the receipt", async () => {
    const tokenized = await sandboxPayment("4000056655665556", "BB-BOOT78");
    const driver = await testDriver();
    const result = await payOnlineAndDispatch({
      reference: "BB-BOOT78",
      paymentToken: tokenized.paymentToken,
      cardLast4: tokenized.cardLast4,
      cardBin: tokenized.cardBin,
      cardName: "Demo Driver",
      idempotencyKey: "online-boot78-debit",
      driverId: driver.id,
    });
    expect(result.paymentStatus).toBe("SUCCEEDED");
    expect(result.record.surchargeCents).toBe(0);
    expect(result.record.feeCents + result.record.surchargeCents).toBe(7800);
    expect(result.record.paymentFunding).toBe("DEBIT");
    expect(result.record.vehicleMake).toBe("Toyota");
    expect(result.record.vehicleModel).toBe("Camry");
    expect(result.record.vehicleColor).toBe("Silver");
  });
});
