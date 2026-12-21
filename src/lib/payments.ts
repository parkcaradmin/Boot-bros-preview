import { randomBytes } from "node:crypto";
import { PROCESSOR_NAME, RELEASE_FEE_CENTS } from "@/lib/constants";
import { sql, type QueryFn } from "@/lib/db";
import type { CardFunding } from "@/lib/bin";
import { processingFeeCents, tenderForFunding, tenderForMethod, type PaymentTender } from "@/lib/fees";
import { normalizeLookup } from "@/lib/validation";

export type SandboxDecision = {
  approved: boolean;
  last4: string;
  processorRef: string;
  reason?: string;
};

export type PaymentMethod = "CARD_ONLINE" | "CASH_ON_SITE" | "CARD_ON_SITE";

export function sandboxPaymentsAllowed(
  env: {
    NODE_ENV?: string;
    BOOTBROS_ALLOW_SANDBOX_PAYMENTS?: string;
    CURSOR_APP_ID?: string;
  } = process.env,
): boolean {
  if (env.BOOTBROS_ALLOW_SANDBOX_PAYMENTS === "true") return true;
  if (env.BOOTBROS_ALLOW_SANDBOX_PAYMENTS === "false") return false;
  if (env.NODE_ENV !== "production") return true;
  // The published Boot Bros. demo has no live card processor. Server-issued
  // sandbox tokens stay available there unless the flag is explicitly false.
  return Boolean(env.CURSOR_APP_ID?.trim());
}

export async function createPaymentIntent(reference: string): Promise<string> {
  const normalized = normalizeLookup(reference);
  if (!normalized) throw new Error("A boot reference is required before checkout.");
  const token = `bbpi_${randomBytes(24).toString("hex")}`;
  await sql("insert into payment_intents (token, reference) values ($1, $2)", [token, normalized]);
  return token;
}

export async function evaluateServerPaymentToken(
  paymentToken: string,
  cardLast4: string,
  reference: string,
  query: QueryFn = sql,
): Promise<SandboxDecision> {
  const token = paymentToken.trim();
  const last4 = cardLast4.trim();
  const normalized = normalizeLookup(reference);
  const rows = await query<{ reference: string; consumed_at: string | Date | null }>(
    "select reference, consumed_at from payment_intents where token = $1",
    [token],
  );
  const intent = rows[0];
  if (!intent || intent.consumed_at || intent.reference !== normalized || !/^\d{4}$/.test(last4)) {
    return {
      approved: false,
      last4,
      processorRef: "",
      reason: "A server-issued Boot Bros. payment token is required. Client-minted sandbox tokens are not accepted.",
    };
  }
  if (!sandboxPaymentsAllowed()) {
    return {
      approved: false,
      last4,
      processorRef: "",
      reason: "Sandbox card payments are disabled in production until BOOTBROS_ALLOW_SANDBOX_PAYMENTS is enabled.",
    };
  }
  await query("update payment_intents set consumed_at = $2 where token = $1 and consumed_at is null", [
    token,
    new Date().toISOString(),
  ]);
  const processorRef = `EPX-BRIC-${last4}-${token.slice(-8).toUpperCase()}`;
  if (last4 === "4242" || last4 === "5556" || last4 === "5100") return { approved: true, last4, processorRef };
  if (last4 === "0002") {
    return {
      approved: false,
      last4,
      processorRef,
      reason: "North.com EPX sandbox declined this card (0002).",
    };
  }
  return {
    approved: false,
    last4,
    processorRef,
    reason: "Sandbox accepts credit card 4242, debit card 5556, and prepaid card 5100. Tokens ending in 0002 decline.",
  };
}

export function containsRawCardData(body: Record<string, unknown>): boolean {
  const blocked = ["cardNumber", "card_number", "pan", "cvc", "cvv", "securityCode"];
  return blocked.some((key) => key in body && body[key] != null && String(body[key]).trim() !== "");
}

export function paymentAmounts(method: PaymentMethod = "CARD_ONLINE", funding?: CardFunding | "CASH") {
  const tender: PaymentTender = funding ? tenderForFunding(funding) : tenderForMethod(method);
  const surchargeCents = processingFeeCents(tender);
  return {
    amountCents: RELEASE_FEE_CENTS,
    surchargeCents,
    totalCents: RELEASE_FEE_CENTS + surchargeCents,
    processor: PROCESSOR_NAME,
    tender,
  };
}
