import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { submitPropertyInquiry } from "@/lib/properties";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await enforceRateLimit(`property:${clientKey(request)}`, 8, 60 * 60_000);
    const body = (await request.json()) as {
      propertyName?: string;
      contactName?: string;
      contactEmail?: string;
      contactPhone?: string;
      city?: string;
      notes?: string;
      propertyType?: string;
      lotAddress?: string;
      spaces?: number | string;
      patrolPreference?: string;
      parkcarInterest?: boolean;
    };
    const inquiry = await submitPropertyInquiry({
      propertyName: body.propertyName ?? "",
      contactName: body.contactName ?? "",
      contactEmail: body.contactEmail ?? "",
      contactPhone: body.contactPhone ?? "",
      city: body.city ?? "",
      notes: body.notes,
      propertyType: body.propertyType,
      lotAddress: body.lotAddress,
      spaces: body.spaces,
      patrolPreference: body.patrolPreference,
      parkcarInterest: body.parkcarInterest,
    });
    return Response.json({ inquiry });
  } catch (error) {
    return jsonError(error);
  }
}
