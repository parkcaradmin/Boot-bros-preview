import { describe, expect, it } from "vitest";
import { RELEASE_FEE_CENTS } from "@/lib/constants";
import { detectCardFunding } from "@/lib/bin";
import {
  creditCardFeeCents,
  formatUsd,
  processingFeeCents,
  releaseFeeCents,
  totalDueCents,
} from "@/lib/fees";
import { paymentAmounts } from "@/lib/payments";
import { browardLicenseNumber, businessAddress, PRICING_LINE } from "@/lib/company";

describe("release fee and credit card fee", () => {
  it("charges the 3% fee on credit cards only", async () => {
    expect(RELEASE_FEE_CENTS).toBe(7800);
    expect(releaseFeeCents()).toBe(7800);
    expect(Math.round(7800 * 0.03)).toBe(234);
    expect(creditCardFeeCents()).toBe(234);
    expect(processingFeeCents("CARD")).toBe(234);
    expect(totalDueCents("CARD")).toBe(8034);
    expect(processingFeeCents("CASH")).toBe(0);
    expect(processingFeeCents("DEBIT")).toBe(0);
    expect(totalDueCents("CASH")).toBe(7800);
    expect(totalDueCents("DEBIT")).toBe(7800);
    expect(formatUsd(234)).toBe("$2.34");
    expect(formatUsd(8034)).toBe("$80.34");
    expect(formatUsd(7800)).toBe("$78.00");
    expect(formatUsd(0)).toBe("$0.00");
    expect(PRICING_LINE).toBe("Cash & Debit: $78.00 ($0 fee) · Credit Card: $80.34 (3% credit card fee)");
    expect(paymentAmounts("CARD_ONLINE", "CREDIT")).toMatchObject({
      amountCents: 7800,
      surchargeCents: 234,
      totalCents: 8034,
    });
    expect(paymentAmounts("CARD_ONLINE", "DEBIT")).toMatchObject({
      amountCents: 7800,
      surchargeCents: 0,
      totalCents: 7800,
    });
    expect(paymentAmounts("CARD_ON_SITE", "PREPAID")).toMatchObject({
      amountCents: 7800,
      surchargeCents: 0,
      totalCents: 7800,
    });
    expect(paymentAmounts("CASH_ON_SITE", "CASH")).toMatchObject({
      amountCents: 7800,
      surchargeCents: 0,
      totalCents: 7800,
    });
    expect(await detectCardFunding("424242", "4242")).toMatchObject({ funding: "CREDIT" });
    expect(await detectCardFunding("400005", "5556")).toMatchObject({ funding: "DEBIT" });
    expect(await detectCardFunding("510510", "5100")).toMatchObject({ funding: "PREPAID" });
    expect(browardLicenseNumber({})).toBe("TL #PENDING");
    expect(businessAddress({})).toBe("TBD");
    expect(businessAddress({ BOOTBROS_ADDRESS: "100 Example Ave" })).toBe("100 Example Ave");
  });
});
