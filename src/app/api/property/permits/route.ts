import { requirePropertySession } from "@/lib/auth";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { addPermit, importPermitsCsv, revokePermit, searchPermits } from "@/lib/properties";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await readyDb();
    const session = await requirePropertySession(request);
    const url = new URL(request.url);
    const permits = await searchPermits(session.id, url.searchParams.get("propertyId") ?? "", url.searchParams.get("q") ?? "");
    return Response.json({ permits });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    const session = await requirePropertySession(request);
    const body = (await request.json()) as {
      propertyId?: string;
      plate?: string;
      unit?: string;
      vehicleNote?: string;
      expiresAt?: string;
      csv?: string;
      revokeId?: string;
    };
    if (body.revokeId) {
      await revokePermit(session.id, body.propertyId ?? "", body.revokeId);
      return Response.json({ revoked: true });
    }
    if (body.csv) {
      const result = await importPermitsCsv(session.id, body.propertyId ?? "", body.csv);
      return Response.json(result);
    }
    const permit = await addPermit({
      operatorId: session.id,
      propertyId: body.propertyId ?? "",
      plate: body.plate ?? "",
      unit: body.unit,
      vehicleNote: body.vehicleNote,
      expiresAt: body.expiresAt,
    });
    return Response.json({ permit });
  } catch (error) {
    return jsonError(error);
  }
}
