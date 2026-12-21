const PUBLIC_ORIGINS = new Set([
  "http://127.0.0.1:3000",
  "http://localhost:3000",
  "https://boot-bros.apps.grok.bot",
]);

export function clientKey(request: Request): string {
  const trustProxy =
    (process.env.CURSOR_APP_ID?.trim() ?? "") !== "" || process.env.BOOTBROS_TRUST_PROXY === "1";
  if (!trustProxy) return "local";
  const forwarded = request.headers.get("x-forwarded-for");
  const hops = forwarded?.split(",").map((part) => part.trim()).filter(Boolean) ?? [];
  const proxyHop = hops.at(-1);
  return (proxyHop || "local").slice(0, 80);
}

function allowedOrigins(request: Request): Set<string> {
  const allowed = new Set(PUBLIC_ORIGINS);
  const configured = process.env.BOOTBROS_PUBLIC_ORIGIN?.trim().replace(/\/$/, "");
  if (configured) allowed.add(configured);
  try {
    allowed.add(new URL(request.url).origin);
  } catch {
    // Ignore a malformed request URL and keep the explicit allowlist.
  }
  return allowed;
}

export function assertSameOriginWrite(request: Request): void {
  if (request.method === "GET" || request.method === "HEAD") return;
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return;
  if (site) {
    throw Object.assign(new Error("Cross-site requests are not accepted."), { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") {
    throw Object.assign(new Error("This action must come from the Boot Bros. portal."), { status: 403 });
  }
  const normalized = origin.trim().replace(/\/$/, "");
  if (!allowedOrigins(request).has(normalized)) {
    throw Object.assign(new Error("This action must come from the Boot Bros. portal."), { status: 403 });
  }
}

export function jsonError(error: unknown, fallback = 400): Response {
  const status = typeof error === "object" && error && "status" in error && typeof error.status === "number"
    ? error.status
    : fallback;
  const message = error instanceof Error ? error.message : "Request failed";
  return Response.json({ error: message }, { status });
}
