import { clientKey, jsonError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";
import { lookupImmobilization } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await readyDb();
    await enforceRateLimit(`lookup:${clientKey(request)}`, 30, 10 * 60_000);
    const body = (await request.json()) as { query?: string };
    const record = await lookupImmobilization(body.query ?? "");
    if (!record) {
      return Response.json({ error: "No immobilization record matches that plate or reference." }, { status: 404 });
    }
    return Response.json({ record });
  } catch (error) {
    return jsonError(error);
  }
}
