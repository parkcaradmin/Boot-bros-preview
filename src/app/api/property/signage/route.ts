import { requirePropertySession } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { requirePropertyAccess, warningSignageSpec } from "@/lib/properties";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await readyDb();
    const session = await requirePropertySession(request);
    const propertyId = new URL(request.url).searchParams.get("propertyId") ?? "";
    const property = await requirePropertyAccess(session.id, propertyId);
    return new Response(warningSignageSpec(property), {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "content-disposition": `attachment; filename="boot-bros-signage-${property.id}.txt"`,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
