import { requireDriverSession } from "@/lib/auth";
import { detectCardFunding } from "@/lib/bin";
import { paymentAmounts } from "@/lib/payments";
import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await requireDriverSession(request);
    await enforceRateLimit(`pay-bin:${clientKey(request)}`, 40, 10 * 60_000);
    const body = (await request.json()) as { cardBin?: string; cardLast4?: string };
    const detected = await detectCardFunding(body.cardBin ?? "", body.cardLast4);
    const amounts = paymentAmounts("CARD_ONLINE", detected.funding);
    return Response.json({
      funding: detected.funding,
      surchargeCents: amounts.surchargeCents,
      totalCents: amounts.totalCents,
    });
  } catch (error) {
    return jsonError(error);
  }
}
