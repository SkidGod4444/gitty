import "server-only";

import { mkdir } from "node:fs/promises";
import path from "node:path";

/**
 * Tiny database layer: parameterized SQL over Postgres.
 *
 * - With DATABASE_URL set, connects to that Postgres (production, staging).
 * - Without it, uses an embedded Postgres (PGlite) stored in ./.data so local
 *   development needs no database server.
 *
 * Nothing connects at import time: `next build` imports every route.
 */
export type Db = {
  query<T = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<T[]>;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS github_repos (
  owner_user_id   TEXT NOT NULL,
  repo_id         TEXT NOT NULL,
  installation_id TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  default_branch  TEXT NOT NULL,
  is_private      BOOLEAN NOT NULL,
  synced_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_user_id, repo_id)
);

CREATE TABLE IF NOT EXISTS shares (
  id              TEXT PRIMARY KEY,
  owner_user_id   TEXT NOT NULL,
  installation_id TEXT NOT NULL,
  repo_id         TEXT NOT NULL,
  repo_full_name  TEXT NOT NULL,
  ref             TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  expires_at      TIMESTAMPTZ,
  revoked_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS shares_owner_idx ON shares (owner_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS share_views (
  id             BIGSERIAL PRIMARY KEY,
  share_id       TEXT NOT NULL REFERENCES shares (id) ON DELETE CASCADE,
  viewer_user_id TEXT NOT NULL,
  viewer_email   TEXT NOT NULL,
  path           TEXT NOT NULL,
  viewed_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS share_views_share_idx ON share_views (share_id, viewed_at DESC);
`;

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  let db: Db;

  if (url) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(url, { max: 5, onnotice: () => {} });
    db = {
      async query<T>(text: string, params: unknown[] = []) {
        const rows = await sql.unsafe(text, params as never[]);
        return rows as unknown as T[];
      },
    };
    await sql.unsafe(SCHEMA);
  } else {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL is required in production.");
    }
    const { PGlite } = await import("@electric-sql/pglite");
    const dataDir = path.join(process.cwd(), ".data", "pglite");
    await mkdir(dataDir, { recursive: true });
    const pg = await PGlite.create(dataDir);
    db = {
      async query<T>(text: string, params: unknown[] = []) {
        const result = await pg.query<T>(text, params);
        return result.rows;
      },
    };
    await pg.exec(SCHEMA);
  }

  return db;
}

// One connection per process, surviving dev hot reloads.
const globalForDb = globalThis as unknown as { __gittyDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!globalForDb.__gittyDb) {
    globalForDb.__gittyDb = connect().catch((error) => {
      globalForDb.__gittyDb = undefined;
      throw error;
    });
  }
  return globalForDb.__gittyDb;
}
