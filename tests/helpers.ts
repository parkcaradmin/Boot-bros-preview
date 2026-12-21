import { resetDbForTests, sql } from "@/lib/db";
import { seedOperatorsForTests } from "@/lib/seed";

export async function freshDb(): Promise<void> {
  process.env.BOOTBROS_DB_MEMORY = "1";
  process.env.BOOTBROS_DEV_PASSWORD = "bootbros-test-operator";
  await resetDbForTests();
  await sql("select 1 as ok");
  await seedOperatorsForTests();
}
