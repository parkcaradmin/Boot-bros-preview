import { requirePropertySession } from "@/lib/auth";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { signPropertyContract } from "@/lib/properties";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    const session = await requirePropertySession(request);
    const body = (await request.json()) as { propertyId?: string; signerName?: string; signerTitle?: string };
    const contract = await signPropertyContract({
      operatorId: session.id,
      propertyId: body.propertyId ?? "",
      signerName: body.signerName ?? "",
      signerTitle: body.signerTitle ?? "",
    });
    return Response.json({ contract });
  } catch (error) {
    return jsonError(error);
  }
}
