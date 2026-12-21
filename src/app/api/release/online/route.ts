import { requireDriverSession } from "@/lib/auth";
import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { containsRawCardData } from "@/lib/payments";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";
import { payOnlineAndDispatch } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    const driver = await requireDriverSession(request);
    await enforceRateLimit(`pay:${clientKey(request)}`, 12, 10 * 60_000);
    const body = (await request.json()) as Record<string, unknown>;
    if (containsRawCardData(body)) {
      throw new Error("Raw card numbers and security codes are not accepted. Send a North.com EPX BRIC token.");
    }
    const result = await payOnlineAndDispatch({
      reference: typeof body.reference === "string" ? body.reference : "",
      paymentToken: typeof body.paymentToken === "string" ? body.paymentToken : "",
      cardLast4: typeof body.cardLast4 === "string" ? body.cardLast4 : "",
      cardName: typeof body.cardName === "string" ? body.cardName : "",
      idempotencyKey: typeof body.idempotencyKey === "string" ? body.idempotencyKey : "",
      driverId: driver.id,
      cardBin: typeof body.cardBin === "string" ? body.cardBin : "",
    });
    const status = result.paymentStatus === "SUCCEEDED" ? 200 : 402;
    return Response.json(result, { status });
  } catch (error) {
    return jsonError(error);
  }
}
