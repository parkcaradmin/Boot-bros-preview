import { requireDriverSession } from "@/lib/auth";
import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { createPaymentIntent } from "@/lib/payments";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";
import { getByReference } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await requireDriverSession(request);
    await enforceRateLimit(`pay-intent:${clientKey(request)}`, 20, 10 * 60_000);
    const body = (await request.json()) as { reference?: string };
    const record = await getByReference(body.reference ?? "");
    if (!record) throw new Error("No immobilization record matches that reference.");
    if (record.paymentStatus !== "UNPAID") throw new Error("This release fee is already paid.");
    const paymentToken = await createPaymentIntent(record.reference);
    return Response.json({ paymentToken, reference: record.reference });
  } catch (error) {
    return jsonError(error);
  }
}
