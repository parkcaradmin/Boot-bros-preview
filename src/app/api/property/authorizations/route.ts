import { requirePropertySession } from "@/lib/auth";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { addBootAuthorization } from "@/lib/properties";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    const session = await requirePropertySession(request);
    const body = (await request.json()) as {
      propertyId?: string;
      plate?: string;
      signerName?: string;
      signerTitle?: string;
      authorizedOn?: string;
      notes?: string;
    };
    const authorization = await addBootAuthorization({
      operatorId: session.id,
      propertyId: body.propertyId ?? "",
      plate: body.plate ?? "",
      signerName: body.signerName ?? "",
      signerTitle: body.signerTitle ?? "",
      authorizedOn: body.authorizedOn ?? "",
      notes: body.notes,
    });
    return Response.json({ authorization });
  } catch (error) {
    return jsonError(error);
  }
}
