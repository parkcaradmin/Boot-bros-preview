import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";
import { dispatchPayOnSite } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await enforceRateLimit(`onsite:${clientKey(request)}`, 12, 10 * 60_000);
    const body = (await request.json()) as { reference?: string };
    const record = await dispatchPayOnSite(body.reference ?? "");
    return Response.json({
      record,
      message:
        "A Boot Bros. technician is dispatched. Cash & Debit: $78.00 ($0 fee) · Credit Card: $80.34 (3% credit card fee). Pay the technician right before boot removal. You will also receive a physical receipt from the technician upon arrival and boot removal.",
    });
  } catch (error) {
    return jsonError(error);
  }
}
