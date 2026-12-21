import { destroySession, sessionCookie } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    const cookie = request.headers.get("cookie") ?? "";
    const match = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
    const value = match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : undefined;
    await destroySession(value);
    const response = Response.json({ ok: true });
    const cleared = sessionCookie("", 0);
    response.headers.append(
      "Set-Cookie",
      `${cleared.name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${cleared.secure ? "; Secure" : ""}`,
    );
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
