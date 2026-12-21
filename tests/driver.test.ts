import { beforeEach, describe, expect, it } from "vitest";
import { POST as lookup } from "@/app/api/lookup/route";
import { POST as online } from "@/app/api/release/online/route";
import { POST as onsite } from "@/app/api/release/onsite/route";
import { submitDriverDispute, updateDisputeStatus } from "@/lib/appeals";
import { createDriverSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { disputeWindow } from "@/lib/dispute-window";
import { authenticateDriver, registerDriver } from "@/lib/drivers";
import { createPaymentIntent } from "@/lib/payments";
import { advanceStatus, listDriverReceipts, payOnlineAndDispatch } from "@/lib/records";
import { tokenizeSandboxCard } from "@/lib/tokenize";
import { freshDb } from "./helpers";

function sameOrigin(url: string, body: unknown, cookie?: string) {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://127.0.0.1:3000",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe("driver accounts, receipts, and disputes", () => {
  beforeEach(async () => {
    await freshDb();
  });

  it("keeps plate lookup and on-site dispatch open without a driver sign-in", async () => {
    const lookupResponse = await lookup(
      sameOrigin("http://127.0.0.1:3000/api/lookup", { query: "BOOT78" }),
    );
    expect(lookupResponse.status).toBe(200);
    const onsiteResponse = await onsite(
      sameOrigin("http://127.0.0.1:3000/api/release/onsite", { reference: "BB-MIA404" }),
    );
    expect(onsiteResponse.status).toBe(200);
    const onlineResponse = await online(
      sameOrigin("http://127.0.0.1:3000/api/release/online", {
        reference: "BB-BOOT78",
        paymentToken: "bbpi_missing",
        cardLast4: "4242",
        cardName: "Demo Driver",
        idempotencyKey: "online-no-driver",
      }),
    );
    expect(onlineResponse.status).toBe(401);
  });

  it("saves the online digital receipt to the driver account and issues a physical receipt", async () => {
    const driver = await registerDriver({
      name: "Casey Driver",
      phone: "954-555-0199",
      password: "driver-pass-1",
    });
    expect(await authenticateDriver("9545550199", "driver-pass-1")).toMatchObject({ id: driver.id });
    const tokenized = tokenizeSandboxCard({ cardNumber: "4242424242424242", expiry: "12/28", cvc: "424" });
    const paid = await payOnlineAndDispatch({
      reference: "BB-BOOT78",
      paymentToken: await createPaymentIntent("BB-BOOT78"),
      cardLast4: tokenized.cardLast4,
      cardBin: tokenized.cardBin,
      cardName: "Casey Driver",
      idempotencyKey: "online-driver-receipt",
      driverId: driver.id,
    });
    expect(paid.record.driverId).toBe(driver.id);
    expect(paid.record.receiptCode).toBeTruthy();
    const receipts = await listDriverReceipts(driver.id);
    expect(receipts).toHaveLength(1);
    expect(receipts[0]?.receiptCode).toBe(paid.record.receiptCode);
    expect(receipts[0]?.technicianName).toMatch(/\s/);
    expect(receipts[0]?.vehicleMake).toBe("Toyota");
    expect(receipts[0]?.immobilizationReason).toMatch(/overnight/i);
    expect(receipts[0]?.paymentFunding).toBe("CREDIT");

    const cookie = await createDriverSession(driver.id);
    const onlineResponse = await online(
      sameOrigin(
        "http://127.0.0.1:3000/api/release/online",
        {
          reference: "BB-BOOT78",
          paymentToken: "bbpi_replay",
          cardLast4: "4242",
          cardName: "Casey Driver",
          idempotencyKey: "online-driver-receipt",
        },
        `bb_session=${encodeURIComponent(cookie)}`,
      ),
    );
    expect(onlineResponse.status).toBe(200);

    await advanceStatus("BB-BOOT78", "TECH_ON_SITE");
    const released = await advanceStatus("BB-BOOT78", "RELEASED");
    expect(released.physicalReceiptIssued).toBe(true);
    expect(released.physicalReceiptNumber).toMatch(/^PR-/);
  });

  it("accepts a dispute within 15 days and rejects one after the window closes", async () => {
    const driver = await registerDriver({
      name: "Riley Driver",
      email: "riley@example.com",
      password: "driver-pass-1",
    });
    const tokenized = tokenizeSandboxCard({ cardNumber: "4242424242424242", expiry: "12/28", cvc: "424" });
    const paid = await payOnlineAndDispatch({
      reference: "BB-BOOT78",
      paymentToken: await createPaymentIntent("BB-BOOT78"),
      cardLast4: tokenized.cardLast4,
      cardBin: tokenized.cardBin,
      cardName: "Riley Driver",
      idempotencyKey: "online-dispute-open",
      driverId: driver.id,
    });
    const open = disputeWindow(new Date(paid.record.paidAt!));
    expect(open.open).toBe(true);
    expect(open.daysRemaining).toBeGreaterThan(0);

    const dispute = await submitDriverDispute({
      driverId: driver.id,
      driverName: driver.name,
      driverEmail: driver.email,
      driverPhone: driver.phone,
      receiptCode: paid.record.receiptCode!,
      reasonCode: "VALID_PERMIT",
      details: "The vehicle had a valid resident permit on file for this garage.",
      evidenceNotes: "Photo of the resident permit.",
      evidenceReference: "permit-photo-12",
    });
    expect(dispute.appealCode).toMatch(/^APL-/);
    expect(dispute.status).toBe("SUBMITTED");
    const reviewed = await updateDisputeStatus(dispute.appealCode, "UNDER_REVIEW");
    expect(reviewed.status).toBe("UNDER_REVIEW");

    const other = await registerDriver({
      name: "Late Driver",
      email: "late@example.com",
      password: "driver-pass-1",
    });
    const latePay = await payOnlineAndDispatch({
      reference: "BB-MIA404",
      paymentToken: await createPaymentIntent("BB-MIA404"),
      cardLast4: tokenized.cardLast4,
      cardBin: tokenized.cardBin,
      cardName: "Late Driver",
      idempotencyKey: "online-dispute-late",
      driverId: other.id,
    });
    const closedAt = new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString();
    await sql("update immobilizations set paid_at = $2, booted_at = $2 where reference = $1", ["BB-MIA404", closedAt]);
    expect(disputeWindow(new Date(closedAt)).open).toBe(false);
    await expect(
      submitDriverDispute({
        driverId: other.id,
        driverName: other.name,
        driverEmail: other.email,
        driverPhone: other.phone,
        receiptCode: latePay.record.receiptCode!,
        reasonCode: "OVERCHARGE",
        details: "The card total does not match the posted release fee.",
      }),
    ).rejects.toThrow(/15-day dispute window closed/);
  });
});
