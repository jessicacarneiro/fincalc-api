import fastifyPostgres from "@fastify/postgres";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import fp from "fastify-plugin";
import * as schema from "../db/schema.js";

export interface DatabasePluginOptions {
  /** Maximum number of clients in the pool. Defaults to 10. */
  max?: number;
}

declare module "fastify" {
  interface FastifyInstance {
    db: NodePgDatabase<typeof schema>;
    checkDatabaseHealth: () => Promise<boolean>;
  }
}

export default fp<DatabasePluginOptions>(
  async function databasePlugin(fastify, options) {
    await fastify.register(fastifyPostgres, {
      connectionString: fastify.config.DATABASE_URL,
      max: options?.max ?? 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });

    // @fastify/postgres owns the pool lifecycle (it ends the pool on close),
    // so Drizzle can safely share the same pool.
    fastify.decorate("db", drizzle(fastify.pg.pool, { schema }));

    fastify.decorate("checkDatabaseHealth", async () => {
      try {
        await fastify.pg.query("SELECT 1");
        return true;
      } catch (err) {
        fastify.log.error({ err }, "database health check failed");
        return false;
      }
    });
  },
  {
    name: "database",
    dependencies: ["config"],
  },
);
