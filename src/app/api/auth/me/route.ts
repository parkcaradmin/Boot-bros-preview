import { getRequestDriverSession, getRequestSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await readyDb();
    const session = await getRequestSession(request);
    const driver = session ? null : await getRequestDriverSession(request);
    return Response.json(
      { operator: session, driver },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return jsonError(error, 500);
  }
}
