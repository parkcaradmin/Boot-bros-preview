import { digitsOnly } from "@/lib/validation";

export type SandboxToken = {
  paymentToken: string;
  cardLast4: string;
  cardBin: string;
};

function randomNonce(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function tokenizeSandboxCard(input: {
  cardNumber: string;
  expiry: string;
  cvc: string;
}): SandboxToken {
  const digits = digitsOnly(input.cardNumber);
  if (digits.length < 13 || digits.length > 19) {
    throw new Error("Enter a sandbox card number of 13 to 19 digits.");
  }
  if (!/^\d{2}\/\d{2}$/.test(input.expiry.trim())) {
    throw new Error("Expiry must be MM/YY.");
  }
  if (!/^\d{3,4}$/.test(input.cvc.trim())) {
    throw new Error("Enter the card security code.");
  }
  const cardLast4 = digits.slice(-4);
  return {
    paymentToken: `bric_sandbox_${cardLast4}_${randomNonce()}`,
    cardLast4,
    cardBin: digits.slice(0, 6),
  };
}
