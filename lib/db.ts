import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/postgres-js";
import { drizzle as drizzleNodePostgres } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import postgres from "postgres";
import * as schema from "./supabase/schema";

// In Next.js dev mode, module re-evaluation on hot reload creates a new
// postgres() pool each time. Storing on globalThis reuses the same pool
// across reloads so connections don't pile up and exhaust Supabase's limit.
declare global {
  // eslint-disable-next-line no-var
  var _pgClient: postgres.Sql | undefined;
}

function createNodeDatabase() {
  const client = globalThis._pgClient ?? postgres(process.env.DB_URL!, {
    prepare: false, // Supabase transaction pooler
    max: 10,
    idle_timeout: 120,
    max_lifetime: 300,
    connect_timeout: 10,
  });

  if (process.env.NODE_ENV !== "production") {
    globalThis._pgClient = client;
  }

  return drizzle(client, { schema });
}

function createWorkerDatabase(): ReturnType<typeof createNodeDatabase> {
  type Database = ReturnType<typeof createNodeDatabase>;
  const databases = new WeakMap<object, Database>();

  // OpenNext provides a distinct context for each invocation. Resolve db when
  // a caller starts a query so each pool is created in its owning request.
  return new Proxy({} as Database, {
    get(_target, property) {
      const context = getCloudflareContext();
      let database = databases.get(context);
      if (!database) {
        const { DB_URL, HYPERDRIVE } = context.env as {
          DB_URL?: string;
          HYPERDRIVE?: { connectionString?: string };
        };
        // Prefer Hyperdrive, which pools origin connections between requests.
        // Keep DB_URL as a fallback for environments without the binding.
        const connectionString = HYPERDRIVE?.connectionString || DB_URL;
        if (!connectionString) {
          throw new Error("Missing Cloudflare Hyperdrive binding or Worker secret DB_URL");
        }

        // Cloudflare currently documents Drizzle + postgres-js as unsupported
        // with Hyperdrive. Use Drizzle's node-postgres adapter in Workers; its
        // Pool connects lazily on the first query, so no socket opens at startup.
        const client = new Pool({
          connectionString,
          max: 4, // Leave room for other outbound connections on the same request.
          connectionTimeoutMillis: 10_000,
        });
        database = drizzleNodePostgres(client as never, { schema }) as unknown as Database;
        databases.set(context, database);
      }

      const value = Reflect.get(database, property);
      return typeof value === "function" ? value.bind(database) : value;
    },
  });
}

export const db = globalThis.navigator?.userAgent === "Cloudflare-Workers"
  ? createWorkerDatabase()
  : createNodeDatabase();
