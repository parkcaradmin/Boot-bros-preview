import { createDriverSession, sessionCookie } from "@/lib/auth";
import { SESSION_HOURS } from "@/lib/constants";
import { serializeSessionCookie } from "@/lib/cookies";
import { registerDriver } from "@/lib/drivers";
import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await enforceRateLimit(`driver-register:${clientKey(request)}`, 8, 15 * 60_000);
    const body = (await request.json()) as { name?: string; email?: string; phone?: string; password?: string };
    const driver = await registerDriver({
      name: body.name ?? "",
      email: body.email,
      phone: body.phone,
      password: body.password ?? "",
    });
    const token = await createDriverSession(driver.id);
    const response = Response.json({ driver });
    response.headers.append("Set-Cookie", serializeSessionCookie(sessionCookie(token, SESSION_HOURS * 60 * 60)));
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
