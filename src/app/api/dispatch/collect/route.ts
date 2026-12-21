import { requireCollectSession } from "@/lib/auth";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";
import { collectOnSiteAndRelease } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await requireCollectSession(request);
    const body = (await request.json()) as {
      reference?: string;
      method?: "CASH_ON_SITE" | "CARD_ON_SITE";
      idempotencyKey?: string;
      cardBin?: string;
    };
    if (body.method !== "CASH_ON_SITE" && body.method !== "CARD_ON_SITE") {
      throw new Error("Choose cash or card for the on-site collection.");
    }
    const record = await collectOnSiteAndRelease(
      body.reference ?? "",
      body.method,
      body.idempotencyKey ?? "",
      body.cardBin,
    );
    return Response.json({ record });
  } catch (error) {
    return jsonError(error);
  }
}
