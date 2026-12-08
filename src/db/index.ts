import path from "node:path";
import fs from "node:fs";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import { seedIfEmpty } from "./seed";

export type DB = NodePgDatabase<typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

const g = globalThis as unknown as { __dellasDb?: Promise<DB> };

async function create(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  let db: DB;
  if (url) {
    const { Pool } = await import("pg");
    // Com DATABASE_CA_CERT (certificado do Supabase em Database Settings > SSL) a conexão
    // confere o certificado; sem ele, vale o sslmode da própria DATABASE_URL.
    const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n");
    const pool = new Pool({
      connectionString: ca ? url.replace(/[?&]sslmode=[^&]*/, "") : url,
      max: 3,
      ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
    });
    db = drizzlePg(pool, { schema });
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(db, { migrationsFolder: MIGRATIONS });
  } else {
    // Sem DATABASE_URL: banco local em arquivo (bom para testar no computador).
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
    if (dir !== "memory://") fs.mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir);
    const pdb = drizzle(client, { schema });
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    await migrate(pdb, { migrationsFolder: MIGRATIONS });
    db = pdb as unknown as DB;
  }
  await seedIfEmpty(db);
  return db;
}

export function getDb(): Promise<DB> {
  if (!g.__dellasDb) {
    g.__dellasDb = create().catch((e) => {
      g.__dellasDb = undefined;
      throw e;
    });
  }
  return g.__dellasDb;
}

export { schema };
