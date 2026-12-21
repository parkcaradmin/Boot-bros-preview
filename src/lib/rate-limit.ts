import { sql } from "@/lib/db";

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const now = new Date();
  const rows = await sql<{ window_start: string | Date; count: number }>(
    "select window_start, count from rate_limits where key = $1",
    [key],
  );
  const current = rows[0];
  if (!current) {
    await sql("insert into rate_limits (key, window_start, count) values ($1, $2, 1)", [key, now.toISOString()]);
    return { allowed: true, remaining: limit - 1 };
  }
  const started = current.window_start instanceof Date ? current.window_start : new Date(current.window_start);
  if (now.getTime() - started.getTime() >= windowMs) {
    await sql("update rate_limits set window_start = $2, count = 1 where key = $1", [key, now.toISOString()]);
    return { allowed: true, remaining: limit - 1 };
  }
  if (current.count >= limit) {
    return { allowed: false, remaining: 0 };
  }
  await sql("update rate_limits set count = count + 1 where key = $1", [key]);
  return { allowed: true, remaining: limit - current.count - 1 };
}

export async function enforceRateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  const result = await consumeRateLimit(key, limit, windowMs);
  if (!result.allowed) {
    throw Object.assign(new Error("Too many requests. Wait a few minutes and try again."), { status: 429 });
  }
}
