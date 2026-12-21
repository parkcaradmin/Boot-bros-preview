import { ENROLLMENT_NEXT_STEPS } from "@/lib/enrollment-options";
import { submitPropertyEnrollment } from "@/lib/enrollments";
import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await enforceRateLimit(`enroll:${clientKey(request)}`, 8, 60 * 60_000);
    const body = (await request.json()) as Record<string, unknown>;
    const enrollment = await submitPropertyEnrollment({
      propertyName: typeof body.propertyName === "string" ? body.propertyName : "",
      propertyType: typeof body.propertyType === "string" ? body.propertyType : "",
      propertySubtype: typeof body.propertySubtype === "string" ? body.propertySubtype : "",
      lotAddress: typeof body.lotAddress === "string" ? body.lotAddress : "",
      city: typeof body.city === "string" ? body.city : "",
      zip: typeof body.zip === "string" ? body.zip : "",
      spaces: typeof body.spaces === "number" || typeof body.spaces === "string" ? body.spaces : "",
      contactName: typeof body.contactName === "string" ? body.contactName : "",
      contactRole: typeof body.contactRole === "string" ? body.contactRole : "",
      contactEmail: typeof body.contactEmail === "string" ? body.contactEmail : "",
      contactPhone: typeof body.contactPhone === "string" ? body.contactPhone : "",
      services: body.services,
      notes: typeof body.notes === "string" ? body.notes : "",
    });
    return Response.json({
      enrollment: {
        reference: enrollment.reference,
        propertyName: enrollment.propertyName,
        propertyType: enrollment.propertyType,
        status: enrollment.status,
      },
      nextSteps: ENROLLMENT_NEXT_STEPS,
    });
  } catch (error) {
    return jsonError(error);
  }
}
