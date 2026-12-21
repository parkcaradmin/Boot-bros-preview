import { hashPassword, verifyPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
import { digitsOnly, isEmail, isPhone, requiredText } from "@/lib/validation";

export type DriverAccount = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
};

type DriverRow = DriverAccount & {
  password_hash: string;
  phone_digits: string | null;
};

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export async function registerDriver(input: {
  name: string;
  email?: string;
  phone?: string;
  password: string;
}): Promise<DriverAccount> {
  const name = requiredText(input.name, "Name", 2, 80);
  const password = requiredText(input.password, "Password", 8, 72);
  const emailRaw = input.email?.trim() ?? "";
  const phoneRaw = input.phone?.trim() ?? "";
  if (!emailRaw && !phoneRaw) {
    throw new Error("Enter an email or a phone number for the driver account.");
  }
  const email = emailRaw ? normalizeEmail(emailRaw) : null;
  if (email && !isEmail(email)) throw new Error("Enter a valid email.");
  const phone = phoneRaw || null;
  if (phone && !isPhone(phone)) throw new Error("Enter a valid phone number.");
  const phoneDigits = phone ? digitsOnly(phone) : null;
  if (phoneDigits && phoneDigits.length < 7) throw new Error("Enter a valid phone number.");

  if (email) {
    const existing = await sql<{ id: string }>("select id from drivers where lower(email) = lower($1) limit 1", [email]);
    if (existing[0]) throw new Error("A driver account already uses that email. Sign in instead.");
  }
  if (phoneDigits) {
    const existing = await sql<{ id: string }>("select id from drivers where phone_digits = $1 limit 1", [phoneDigits]);
    if (existing[0]) throw new Error("A driver account already uses that phone number. Sign in instead.");
  }

  const id = newId("drv");
  await sql(
    `insert into drivers (id, name, email, phone, phone_digits, password_hash)
     values ($1, $2, $3, $4, $5, $6)`,
    [id, name, email, phone, phoneDigits, await hashPassword(password)],
  );
  return { id, name, email, phone };
}

export async function authenticateDriver(identifier: string, password: string): Promise<DriverAccount | null> {
  const token = identifier.trim();
  if (!token || !password) return null;
  const rows = token.includes("@")
    ? await sql<DriverRow>(
        "select id, name, email, phone, phone_digits, password_hash from drivers where lower(email) = lower($1) limit 1",
        [token],
      )
    : await sql<DriverRow>(
        "select id, name, email, phone, phone_digits, password_hash from drivers where phone_digits = $1 limit 1",
        [digitsOnly(token)],
      );
  const driver = rows[0];
  if (!driver || !(await verifyPassword(password, driver.password_hash))) return null;
  return { id: driver.id, name: driver.name, email: driver.email, phone: driver.phone };
}

export async function getDriverById(id: string): Promise<DriverAccount | null> {
  const rows = await sql<DriverAccount>("select id, name, email, phone from drivers where id = $1 limit 1", [id]);
  return rows[0] ?? null;
}
