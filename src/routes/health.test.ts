import assert from "node:assert/strict";
import { describe, it } from "node:test";
import Fastify from "fastify";
import healthRoutes from "./health.js";

async function buildHealthApp(dbUp: boolean) {
  const app = Fastify({ logger: false });

  app.decorate("checkDatabaseHealth", async () => dbUp);
  await app.register(healthRoutes, { prefix: "/health" });
  await app.ready();

  return app;
}

describe("GET /health", () => {
  it("returns 200 when the database responds", async () => {
    const app = await buildHealthApp(true);

    try {
      const response = await app.inject({ method: "GET", url: "/health" });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), { status: "ok", db: "up" });
    } finally {
      await app.close();
    }
  });

  it("returns 503 when the database is unreachable", async () => {
    const app = await buildHealthApp(false);

    try {
      const response = await app.inject({ method: "GET", url: "/health" });

      assert.equal(response.statusCode, 503);
      assert.deepEqual(response.json(), { status: "error", db: "down" });
    } finally {
      await app.close();
    }
  });
});
