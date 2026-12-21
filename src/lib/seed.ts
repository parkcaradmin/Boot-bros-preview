import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { sql } from "@/lib/db";

export const DEV_OPERATORS = [
  {
    id: "op-admin",
    email: "admin@bootbros.local",
    name: "Boot Bros. Admin",
    role: "admin",
    technicianId: null,
  },
  {
    id: "op-dispatch",
    email: "operator@bootbros.local",
    name: "Dispatch Desk",
    role: "operator",
    technicianId: null,
  },
  {
    id: "op-tech",
    email: "tech@bootbros.local",
    name: "Elena Ruiz",
    role: "field_tech",
    technicianId: "tech-elena",
  },
  {
    id: "op-property",
    email: "property@bootbros.local",
    name: "Las Olas Property Manager",
    role: "property_manager",
    technicianId: null,
  },
  {
    id: "op-leasing",
    email: "leasing@bootbros.local",
    name: "Las Olas Leasing Agent",
    role: "leasing_agent",
    technicianId: null,
  },
  {
    id: "op-hoa",
    email: "hoa@bootbros.local",
    name: "Galleria HOA Manager",
    role: "hoa_manager",
    technicianId: null,
  },
] as const;

const DEV_PROPERTIES = [
  {
    id: "prop-lasolas",
    name: "Las Olas Riverfront Lot",
    propertyType: "COMMERCIAL",
    lotAddress: "200 Las Olas Circle, Fort Lauderdale, FL",
    city: "Fort Lauderdale",
    spaces: 180,
    patrolPreference: "Overnight commercial patrol",
    members: ["op-property", "op-leasing"],
    bootIds: ["imm-boot78"],
  },
  {
    id: "prop-galleria",
    name: "Galleria East Garage",
    propertyType: "RESIDENTIAL",
    lotAddress: "2414 E Sunrise Blvd, Fort Lauderdale, FL",
    city: "Fort Lauderdale",
    spaces: 420,
    patrolPreference: "Resident and guest lot protection",
    members: ["op-hoa"],
    bootIds: ["imm-mia404"],
  },
] as const;

const DEV_PASSWORD_FILE = ".bootbros-dev-password";

export function shouldSeedDevOperators(
  env: { BOOTBROS_DEV_SEED?: string; NODE_ENV?: string } = process.env,
): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return env.BOOTBROS_DEV_SEED === "1" && env.NODE_ENV !== "production";
}

function assertNonProductionOperators(): void {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo operator credentials are not available in production.");
  }
}

export async function demoOperatorPassword(): Promise<string> {
  assertNonProductionOperators();
  const fromEnv = process.env.BOOTBROS_DEV_PASSWORD?.trim();
  if (fromEnv) return fromEnv;

  const globalPassword = globalThis as unknown as { bootbrosDevPassword?: string };
  if (!globalPassword.bootbrosDevPassword) {
    const filePath = path.join(process.cwd(), DEV_PASSWORD_FILE);
    const saved = await readFile(filePath, "utf8").then((value) => value.trim()).catch(() => "");
    if (saved) {
      globalPassword.bootbrosDevPassword = saved;
    } else {
      globalPassword.bootbrosDevPassword = randomBytes(18).toString("base64url");
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(filePath, `${globalPassword.bootbrosDevPassword}\n`, { mode: 0o600 });
      console.warn(
        "Non-production demo operator password generated. Read it from the local .bootbros-dev-password file.",
      );
    }
  }
  return globalPassword.bootbrosDevPassword;
}

async function insertDevOperators(): Promise<void> {
  assertNonProductionOperators();
  const password = await demoOperatorPassword();
  const seedCache = globalThis as unknown as { bootbrosSeedPassword?: string };
  const syncPassword = seedCache.bootbrosSeedPassword !== password;
  for (const operator of DEV_OPERATORS) {
    const existing = await sql<{ id: string; password_hash: string }>(
      "select id, password_hash from operators where id = $1",
      [operator.id],
    );
    if (existing[0]) {
      const passwordMatches = !syncPassword || (await verifyPassword(password, existing[0].password_hash));
      if (passwordMatches) {
        await sql("update operators set role = $2, technician_id = $3 where id = $1", [
          operator.id,
          operator.role,
          operator.technicianId,
        ]);
      } else {
        await sql("update operators set role = $2, technician_id = $3, password_hash = $4 where id = $1", [
          operator.id,
          operator.role,
          operator.technicianId,
          await hashPassword(password),
        ]);
      }
      continue;
    }
    const passwordHash = await hashPassword(password);
    await sql(
      "insert into operators (id, email, name, role, password_hash, technician_id) values ($1, $2, $3, $4, $5, $6)",
      [operator.id, operator.email, operator.name, operator.role, passwordHash, operator.technicianId],
    );
  }
  seedCache.bootbrosSeedPassword = password;
  await insertDevProperties();
}

async function insertDevProperties(): Promise<void> {
  for (const property of DEV_PROPERTIES) {
    await sql(
      `insert into managed_properties (
         id, name, property_type, lot_address, city, spaces, patrol_preference, service_mode, parkcar_optional, revenue_split_bps
       ) values ($1,$2,$3,$4,$5,$6,$7,'BOOTING_ONLY', false, 0)
       on conflict (id) do nothing`,
      [
        property.id,
        property.name,
        property.propertyType,
        property.lotAddress,
        property.city,
        property.spaces,
        property.patrolPreference,
      ],
    );
    for (const member of property.members) {
      await sql(
        "insert into property_memberships (property_id, operator_id) values ($1, $2) on conflict do nothing",
        [property.id, member],
      );
    }
    for (const bootId of property.bootIds) {
      await sql("update immobilizations set property_id = $2 where id = $1", [bootId, property.id]);
    }
  }
  await sql(
    `insert into property_permits (id, property_id, plate, unit, vehicle_note)
     values ('prm-resident', 'prop-galleria', 'RESIDENT', '12B', 'HOA resident vehicle')
     on conflict (id) do nothing`,
  );
}

export async function seedDevOperators(): Promise<void> {
  if (process.env.NODE_ENV === "production") return;
  if (!shouldSeedDevOperators()) return;
  await insertDevOperators();
}

export function isDemoOperatorEmail(email: string): boolean {
  return DEV_OPERATORS.some((operator) => operator.email === email.trim().toLowerCase());
}

export async function seedOperatorsForTests(): Promise<void> {
  await insertDevOperators();
}
