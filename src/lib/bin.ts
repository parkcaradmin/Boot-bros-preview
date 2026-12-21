export type CardFunding = "CREDIT" | "DEBIT" | "PREPAID";

export type BinDetection = {
  bin: string;
  funding: CardFunding;
  source: "north-epx" | "north-epx-sandbox";
};

const SANDBOX_BINS: Record<string, { funding: CardFunding; last4: string }> = {
  "424242": { funding: "CREDIT", last4: "4242" },
  "400000": { funding: "CREDIT", last4: "0002" },
  "400005": { funding: "DEBIT", last4: "5556" },
  "510510": { funding: "PREPAID", last4: "5100" },
};

export function normalizeBin(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 8) {
    throw new Error("Enter the first 6 to 8 digits of the card for North.com EPX BIN detection.");
  }
  return digits.slice(0, 6);
}

function sandboxDetection(bin: string, last4?: string): BinDetection {
  const entry = SANDBOX_BINS[bin];
  if (!entry) {
    throw new Error("North.com EPX BIN detection could not identify this card as credit, debit, or prepaid.");
  }
  if (last4 && entry.last4 !== last4) {
    throw new Error("North.com EPX BIN detection does not match this card.");
  }
  return { bin, funding: entry.funding, source: "north-epx-sandbox" };
}

export async function detectCardFunding(
  rawBin: string,
  last4?: string,
  env: Record<string, string | undefined> = process.env,
): Promise<BinDetection> {
  const bin = normalizeBin(rawBin);
  const endpoint = env.NORTH_EPX_BIN_URL?.trim();
  if (!endpoint) return sandboxDetection(bin, last4);

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ bin }),
  });
  if (!response.ok) {
    throw new Error("North.com EPX BIN detection is unavailable.");
  }
  const payload = (await response.json()) as { funding?: string };
  const funding = payload.funding?.trim().toUpperCase();
  if (funding !== "CREDIT" && funding !== "DEBIT" && funding !== "PREPAID") {
    throw new Error("North.com EPX BIN detection could not identify this card as credit, debit, or prepaid.");
  }
  return { bin, funding, source: "north-epx" };
}

export function fundingSurchargeApplies(funding: CardFunding): boolean {
  return funding === "CREDIT";
}
