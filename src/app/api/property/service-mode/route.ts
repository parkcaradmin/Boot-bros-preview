import { requirePropertySession } from "@/lib/auth";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { setServiceMode } from "@/lib/properties";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    const session = await requirePropertySession(request);
    const body = (await request.json()) as { propertyId?: string; serviceMode?: string };
    const property = await setServiceMode(session.id, body.propertyId ?? "", body.serviceMode ?? "");
    return Response.json({ property });
  } catch (error) {
    return jsonError(error);
  }
}
