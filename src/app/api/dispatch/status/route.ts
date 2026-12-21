import { requireDispatchSession } from "@/lib/auth";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";
import { advanceStatus, type BootStatus } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    const session = await requireDispatchSession(request);
    const body = (await request.json()) as { reference?: string; status?: BootStatus };
    if (!body.reference || !body.status) throw new Error("Reference and status are required.");
    const record = await advanceStatus(body.reference, body.status, {
      role: session.role,
      technicianId: session.technicianId,
    });
    return Response.json({ record });
  } catch (error) {
    return jsonError(error);
  }
}
