import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";

type Cache = {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
};

const cache = globalThis as unknown as Cache;

export type QueryFn = <T = Record<string, unknown>>(
  text: string,
  params?: unknown[],
) => Promise<T[]>;

function migrationsDir(): string {
  return path.join(process.cwd(), "migrations");
}

function shouldUseMemoryDb(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.NODE_ENV === "test" ||
    process.env.BOOTBROS_DB_MEMORY === "1"
  );
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await cache.dbPool.query(text, params)).rows as T[];
  }
  const building =
    process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building) {
    throw new Error("DATABASE_URL is not set: declare the database in cursor-app.json and publish again");
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

export async function withTransaction<T>(fn: (query: QueryFn) => Promise<T>): Promise<T> {
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    const client = await cache.dbPool.connect();
    try {
      await client.query("begin");
      const query: QueryFn = async (text, params = []) => (await client.query(text, params)).rows;
      const result = await fn(query);
      await client.query("commit");
      return result;
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }
  const db = await getLocal();
  return db.transaction(async (tx) => {
    const query: QueryFn = async (text, params = []) => (await tx.query(text, params)).rows as never;
    return fn(query);
  });
}

async function getLocal(): Promise<PGlite> {
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return cache.dbLocal;
}

async function applyMigrations(db: PGlite): Promise<void> {
  await db.exec("create table if not exists schema_migrations (name text primary key)");
  const done = new Set(
    (await db.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name),
  );
  const files = (await readdir(migrationsDir()).catch(() => [])).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files.filter((f) => !done.has(f))) {
    const migration = await readFile(path.join(migrationsDir(), file), "utf8");
    await db.transaction(async (tx) => {
      await tx.exec(migration);
      await tx.query("insert into schema_migrations (name) values ($1)", [file]);
    });
  }
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(shouldUseMemoryDb() ? undefined : ".pglite");
  try {
    await applyMigrations(db);
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

export async function resetDbForTests(): Promise<void> {
  if (cache.dbLocal) {
    const db = await cache.dbLocal.catch(() => undefined);
    await db?.close().catch(() => undefined);
    cache.dbLocal = undefined;
  }
  if (cache.dbPool) {
    await cache.dbPool.end().catch(() => undefined);
    cache.dbPool = undefined;
  }
}
