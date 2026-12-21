import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_HOURS } from "@/lib/constants";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
import {
  canAccessDispatch,
  canAccessPropertyPortal,
  canCollectOnSite,
  canIssueBoot,
  canManageDispatch,
  isAccountRole,
  type OperatorRole,
} from "@/lib/roles";

const scrypt = promisify(scryptCb);

export type OperatorSession = {
  id: string;
  email: string;
  name: string;
  role: OperatorRole;
  technicianId: string | null;
};

type OperatorRow = {
  id: string;
  email: string;
  name: string;
  role: OperatorRole;
  password_hash: string;
  technician_id: string | null;
};

const sessionCache = globalThis as unknown as { bootbrosSessionSecret?: string };

export function resolveSessionSecret(
  env: { SESSION_SECRET?: string; NODE_ENV?: string } = process.env,
  persisted?: string,
): string {
  const fromEnv = env.SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  if (env.NODE_ENV !== "production") return "bootbros-dev-session";
  if (persisted?.trim()) return persisted.trim();
  throw new Error("SESSION_SECRET is required in production.");
}

export async function ensureSessionSecret(): Promise<string> {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv) {
    sessionCache.bootbrosSessionSecret = fromEnv;
    return fromEnv;
  }
  if (process.env.NODE_ENV !== "production") {
    sessionCache.bootbrosSessionSecret = "bootbros-dev-session";
    return sessionCache.bootbrosSessionSecret;
  }
  if (sessionCache.bootbrosSessionSecret) return sessionCache.bootbrosSessionSecret;
  const existing = await sql<{ value: string }>("select value from app_settings where key = 'session_secret'");
  if (existing[0]?.value) {
    sessionCache.bootbrosSessionSecret = existing[0].value;
    return existing[0].value;
  }
  const generated = randomBytes(32).toString("hex");
  await sql(
    "insert into app_settings (key, value) values ('session_secret', $1) on conflict (key) do nothing",
    [generated],
  );
  const stored = await sql<{ value: string }>("select value from app_settings where key = 'session_secret'");
  if (!stored[0]?.value) {
    throw new Error("SESSION_SECRET is required in production.");
  }
  sessionCache.bootbrosSessionSecret = stored[0].value;
  return stored[0].value;
}

function sessionSecret(): string {
  if (sessionCache.bootbrosSessionSecret) return sessionCache.bootbrosSessionSecret;
  return resolveSessionSecret();
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function signSessionId(sessionId: string): string {
  const sig = createHmac("sha256", sessionSecret()).update(sessionId).digest("hex");
  return `${sessionId}.${sig}`;
}

function readSignedSession(value: string | undefined): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return null;
  const sessionId = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  const expected = createHmac("sha256", sessionSecret()).update(sessionId).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return sessionId;
}

export async function createSession(operatorId: string): Promise<string> {
  const id = newId("sess");
  const expires = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  await sql("insert into sessions (id, operator_id, expires_at) values ($1, $2, $3)", [
    id,
    operatorId,
    expires.toISOString(),
  ]);
  return signSessionId(id);
}

export async function destroySession(cookieValue: string | undefined): Promise<void> {
  const sessionId = readSignedSession(cookieValue);
  if (!sessionId) return;
  await sql("delete from sessions where id = $1", [sessionId]);
  await sql("delete from driver_sessions where id = $1", [sessionId]);
}

export type DriverSession = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
};

export async function createDriverSession(driverId: string): Promise<string> {
  const id = newId("dsess");
  const expires = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  await sql("insert into driver_sessions (id, driver_id, expires_at) values ($1, $2, $3)", [
    id,
    driverId,
    expires.toISOString(),
  ]);
  return signSessionId(id);
}

export async function getDriverSessionFromCookie(cookieValue: string | undefined): Promise<DriverSession | null> {
  const sessionId = readSignedSession(cookieValue);
  if (!sessionId) return null;
  const rows = await sql<DriverSession & { expires_at: string | Date }>(
    `select d.id, d.name, d.email, d.phone, s.expires_at
     from driver_sessions s
     join drivers d on d.id = s.driver_id
     where s.id = $1
     limit 1`,
    [sessionId],
  );
  const row = rows[0];
  if (!row) return null;
  const expires = row.expires_at instanceof Date ? row.expires_at : new Date(row.expires_at);
  if (expires.getTime() <= Date.now()) {
    await sql("delete from driver_sessions where id = $1", [sessionId]);
    return null;
  }
  return { id: row.id, name: row.name, email: row.email, phone: row.phone };
}

export function cookieValueFromRequest(request: Request): string | undefined {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : undefined;
}

export async function getRequestDriverSession(request: Request): Promise<DriverSession | null> {
  return getDriverSessionFromCookie(cookieValueFromRequest(request));
}

export async function getCurrentDriverSession(): Promise<DriverSession | null> {
  const jar = await cookies();
  return getDriverSessionFromCookie(jar.get(SESSION_COOKIE)?.value);
}

export async function requireDriverSession(request: Request): Promise<DriverSession> {
  const session = await getRequestDriverSession(request);
  if (!session) {
    throw Object.assign(new Error("Create or sign in to a driver account before paying online."), { status: 401 });
  }
  return session;
}

export async function getOperatorByEmail(email: string): Promise<OperatorRow | null> {
  const rows = await sql<OperatorRow>(
    "select id, email, name, role, password_hash, technician_id from operators where lower(email) = lower($1) limit 1",
    [email.trim()],
  );
  return rows[0] ?? null;
}

export async function getSessionFromCookie(cookieValue: string | undefined): Promise<OperatorSession | null> {
  const sessionId = readSignedSession(cookieValue);
  if (!sessionId) return null;
  const rows = await sql<OperatorSession & { technician_id: string | null; expires_at: string | Date }>(
    `select o.id, o.email, o.name, o.role, o.technician_id, s.expires_at
     from sessions s
     join operators o on o.id = s.operator_id
     where s.id = $1
     limit 1`,
    [sessionId],
  );
  const row = rows[0];
  if (!row) return null;
  const expires = row.expires_at instanceof Date ? row.expires_at : new Date(row.expires_at);
  if (expires.getTime() <= Date.now()) {
    await sql("delete from sessions where id = $1", [sessionId]);
    return null;
  }
  if (!isAccountRole(row.role)) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    technicianId: row.technician_id,
  };
}

export async function getRequestSession(request: Request): Promise<OperatorSession | null> {
  return getSessionFromCookie(cookieValueFromRequest(request));
}

export async function getCurrentSession(): Promise<OperatorSession | null> {
  const jar = await cookies();
  return getSessionFromCookie(jar.get(SESSION_COOKIE)?.value);
}

export function sessionCookie(value: string, maxAgeSeconds: number) {
  return {
    name: SESSION_COOKIE,
    value,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function requireDispatchSession(request: Request): Promise<OperatorSession> {
  const session = await getRequestSession(request);
  if (!session || !canAccessDispatch(session.role)) {
    throw Object.assign(new Error("Operator sign-in is required for the dispatch console."), { status: 401 });
  }
  return session;
}

export async function requireFullDispatchSession(request: Request): Promise<OperatorSession> {
  const session = await requireDispatchSession(request);
  if (!canManageDispatch(session.role)) {
    throw Object.assign(new Error("Only Boot Bros. operators and admins can perform this dispatch action."), {
      status: 403,
    });
  }
  return session;
}

export async function requireIssueSession(request: Request): Promise<OperatorSession> {
  const session = await requireDispatchSession(request);
  if (!canIssueBoot(session.role)) {
    throw Object.assign(new Error("Field technicians cannot issue boots."), { status: 403 });
  }
  return session;
}

export async function requireCollectSession(request: Request): Promise<OperatorSession> {
  const session = await requireDispatchSession(request);
  if (!canCollectOnSite(session.role)) {
    throw Object.assign(new Error("Field technicians cannot collect on-site fees."), { status: 403 });
  }
  return session;
}

export async function requirePropertySession(request: Request): Promise<OperatorSession> {
  const session = await getRequestSession(request);
  if (!session || !canAccessPropertyPortal(session.role)) {
    throw Object.assign(new Error("Property manager sign-in is required."), { status: 401 });
  }
  return session;
}
