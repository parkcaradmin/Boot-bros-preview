import { ensureSessionSecret } from "@/lib/auth";
import { sql } from "@/lib/db";
import { seedDevOperators } from "@/lib/seed";

export async function readyDb(): Promise<void> {
  await sql("select 1 as ok");
  await ensureSessionSecret();
  await seedDevOperators();
}
