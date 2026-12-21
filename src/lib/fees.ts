import { CARD_SURCHARGE_CENTS, CREDIT_CARD_FEE_RATE, RELEASE_FEE_CENTS } from "@/lib/constants";

export type PaymentTender = "CARD" | "CASH" | "DEBIT";

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function releaseFeeCents(): number {
  return RELEASE_FEE_CENTS;
}

export function cardSurchargeCents(): number {
  return CARD_SURCHARGE_CENTS;
}

export function creditCardFeeCents(baseCents: number = RELEASE_FEE_CENTS): number {
  return Math.round(baseCents * CREDIT_CARD_FEE_RATE);
}

export function processingFeeCents(tender: PaymentTender): number {
  return tender === "CARD" ? creditCardFeeCents() : 0;
}

export function tenderForFunding(funding: "CREDIT" | "DEBIT" | "PREPAID" | "CASH"): PaymentTender {
  if (funding === "CREDIT") return "CARD";
  if (funding === "CASH") return "CASH";
  return "DEBIT";
}

export function totalDueCents(tender: PaymentTender = "CASH"): number {
  return RELEASE_FEE_CENTS + processingFeeCents(tender);
}

export function tenderForMethod(method: string): PaymentTender {
  if (method === "CARD_ONLINE" || method === "CARD_ON_SITE") return "CARD";
  return "CASH";
}

export function assertBaseFee(feeCents: number): void {
  if (feeCents !== RELEASE_FEE_CENTS) {
    throw new Error(`Broward release fee must stay ${formatUsd(RELEASE_FEE_CENTS)}`);
  }
}

export function assertFeeInvariant(feeCents: number, surchargeCents: number): void {
  assertBaseFee(feeCents);
  if (surchargeCents !== 0 && surchargeCents !== creditCardFeeCents()) {
    throw new Error(
      `Processing fee must be ${formatUsd(0)} for cash, debit, or prepaid, or ${formatUsd(creditCardFeeCents())} for credit card`,
    );
  }
}
