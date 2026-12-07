import assert from "node:assert/strict";
import { describe, it } from "node:test";
import Fastify from "fastify";
import authPlugin from "./auth.js";

const API_KEY = "test-api-key-0123456789";

async function buildAuthApp() {
  const app = Fastify({ logger: false });

  await app.register(authPlugin, { apiKey: API_KEY });
  app.get(
    "/protected",
    { preHandler: [app.authenticate] },
    async () => ({ ok: true }),
  );
  await app.ready();

  return app;
}

describe("auth", () => {
  it("allows requests with the correct bearer token", async () => {
    const app = await buildAuthApp();

    try {
      const response = await app.inject({
        method: "GET",
        url: "/protected",
        headers: { authorization: `Bearer ${API_KEY}` },
      });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), { ok: true });
    } finally {
      await app.close();
    }
  });

  it("rejects a missing token with 401", async () => {
    const app = await buildAuthApp();

    try {
      const response = await app.inject({ method: "GET", url: "/protected" });

      assert.equal(response.statusCode, 401);
      assert.equal(response.headers["www-authenticate"], "Bearer");
      assert.deepEqual(response.json(), { error: "Unauthorized" });
    } finally {
      await app.close();
    }
  });

  it("rejects an incorrect token with 401", async () => {
    const app = await buildAuthApp();

    try {
      const response = await app.inject({
        method: "GET",
        url: "/protected",
        headers: { authorization: "Bearer wrong-key-0123456789" },
      });

      assert.equal(response.statusCode, 401);
    } finally {
      await app.close();
    }
  });
});
