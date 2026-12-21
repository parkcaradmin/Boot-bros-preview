import { requireDriverSession } from "@/lib/auth";
import { submitDriverDispute } from "@/lib/appeals";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    const driver = await requireDriverSession(request);
    await enforceRateLimit(`driver-dispute:${driver.id}`, 8, 60 * 60_000);
    const body = (await request.json()) as {
      receiptCode?: string;
      reasonCode?: string;
      details?: string;
      evidenceNotes?: string;
      evidenceReference?: string;
    };
    const dispute = await submitDriverDispute({
      driverId: driver.id,
      driverName: driver.name,
      driverEmail: driver.email,
      driverPhone: driver.phone,
      receiptCode: body.receiptCode ?? "",
      reasonCode: body.reasonCode ?? "",
      details: body.details ?? "",
      evidenceNotes: body.evidenceNotes,
      evidenceReference: body.evidenceReference,
    });
    return Response.json({ dispute });
  } catch (error) {
    return jsonError(error);
  }
}
