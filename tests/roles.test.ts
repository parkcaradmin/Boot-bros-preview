import { beforeEach, describe, expect, it } from "vitest";
import { createSession, getOperatorByEmail, getSessionFromCookie, verifyPassword } from "@/lib/auth";
import { canAccessDispatch, isOperatorRole } from "@/lib/roles";
import { shouldSeedDevOperators } from "@/lib/seed";
import { freshDb } from "./helpers";

describe("role-gating", () => {
  beforeEach(async () => {
    await freshDb();
  });

  it("allows only Boot Bros. operators, techs, and admins into dispatch", () => {
    expect(canAccessDispatch("operator")).toBe(true);
    expect(canAccessDispatch("tech")).toBe(true);
    expect(canAccessDispatch("admin")).toBe(true);
    expect(canAccessDispatch("driver")).toBe(false);
    expect(canAccessDispatch("property_manager")).toBe(false);
    expect(canAccessDispatch("field_tech")).toBe(true);
    expect(canAccessDispatch(null)).toBe(false);
    expect(isOperatorRole("guest")).toBe(false);
  });

  it("creates a signed operator session and rejects unsigned dispatch access", async () => {
    const operator = await getOperatorByEmail("operator@bootbros.local");
    expect(operator).toBeTruthy();
    expect(await verifyPassword("bootbros-test-operator", operator!.password_hash)).toBe(true);
    const cookie = await createSession(operator!.id);
    const session = await getSessionFromCookie(cookie);
    expect(session?.role).toBe("operator");
    expect(canAccessDispatch(session?.role)).toBe(true);
    expect(await getSessionFromCookie(undefined)).toBeNull();
  });

  it("does not auto-seed operators unless the non-production dev toggle is on", () => {
    expect(shouldSeedDevOperators({ BOOTBROS_DEV_SEED: "1", NODE_ENV: "production" })).toBe(false);
    expect(shouldSeedDevOperators({ BOOTBROS_DEV_SEED: "0", NODE_ENV: "development" })).toBe(false);
    expect(shouldSeedDevOperators({ BOOTBROS_DEV_SEED: "1", NODE_ENV: "development" })).toBe(true);
  });
});
