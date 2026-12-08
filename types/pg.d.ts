// The Cloudflare Worker runtime uses pg through Drizzle. The pg package does
// not ship its own TypeScript declarations; keep this small declaration here
// until @types/pg can be installed from the registry.
declare module "pg" {
  export class Pool {
    constructor(config?: {
      connectionString?: string;
      max?: number;
      connectionTimeoutMillis?: number;
    });
  }
}
