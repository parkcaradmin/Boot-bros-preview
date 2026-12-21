import { requireIssueSession } from "@/lib/auth";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";
import { issueBoot } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await requireIssueSession(request);
    const body = (await request.json()) as {
      plate?: string;
      lotName?: string;
      zone?: string;
      address?: string;
      notes?: string;
      photoNotes?: string;
      vehicleMake?: string;
      vehicleModel?: string;
      vehicleColor?: string;
      reason?: string;
    };
    const record = await issueBoot({
      plate: body.plate ?? "",
      lotName: body.lotName ?? "",
      zone: body.zone ?? "",
      address: body.address ?? "",
      notes: body.notes ?? "",
      photoNotes: body.photoNotes,
      vehicleMake: body.vehicleMake ?? "",
      vehicleModel: body.vehicleModel ?? "",
      vehicleColor: body.vehicleColor ?? "",
      reason: body.reason ?? body.notes ?? "",
    });
    return Response.json({ record });
  } catch (error) {
    return jsonError(error);
  }
}
