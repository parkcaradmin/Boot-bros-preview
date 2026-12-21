import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { submitAppeal } from "@/lib/appeals";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await enforceRateLimit(`appeal:${clientKey(request)}`, 8, 60 * 60_000);
    const body = (await request.json()) as {
      lookup?: string;
      reason?: string;
      contactName?: string;
      contactEmail?: string;
      contactPhone?: string;
      evidenceNotes?: string;
    };
    const appeal = await submitAppeal({
      lookup: body.lookup ?? "",
      reason: body.reason ?? "",
      contactName: body.contactName ?? "",
      contactEmail: body.contactEmail ?? "",
      contactPhone: body.contactPhone ?? "",
      evidenceNotes: body.evidenceNotes,
    });
    return Response.json({ appeal });
  } catch (error) {
    return jsonError(error);
  }
}
