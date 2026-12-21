import { createSession, getOperatorByEmail, sessionCookie, verifyPassword } from "@/lib/auth";
import { SESSION_HOURS } from "@/lib/constants";
import { serializeSessionCookie } from "@/lib/cookies";
import { assertSameOriginWrite, clientKey, jsonError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readyDb } from "@/lib/ready";
import { canAccessPropertyPortal } from "@/lib/roles";
import { isDemoOperatorEmail } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await enforceRateLimit(`property-login:${clientKey(request)}`, 10, 15 * 60_000);
    const body = (await request.json()) as { email?: string; password?: string };
    const email = body.email?.trim() ?? "";
    const password = body.password ?? "";
    if (process.env.NODE_ENV === "production" && isDemoOperatorEmail(email)) {
      return Response.json({ error: "Property email or password is incorrect." }, { status: 401 });
    }
    const operator = await getOperatorByEmail(email);
    if (!operator || !(await verifyPassword(password, operator.password_hash)) || !canAccessPropertyPortal(operator.role)) {
      return Response.json({ error: "Property email or password is incorrect." }, { status: 401 });
    }
    const token = await createSession(operator.id);
    const response = Response.json({
      operator: { name: operator.name, email: operator.email, role: operator.role },
    });
    response.headers.append("Set-Cookie", serializeSessionCookie(sessionCookie(token, SESSION_HOURS * 60 * 60)));
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
