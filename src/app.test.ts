import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildApp } from "./app.js";

const API_KEY = "test-api-key-0123456789";

const config = {
  DATABASE_URL: "postgres://localhost:5432/fincalc_test",
  API_KEY,
  CORS_ORIGIN: "http://localhost:3000",
};

describe("buildApp", () => {
  it("answers the CORS preflight for the credit card endpoint", async () => {
    const app = await buildApp({ logger: false, config });

    try {
      const response = await app.inject({
        method: "OPTIONS",
        url: "/api/v1/credit-cards-debts",
        headers: {
          origin: "http://localhost:3000",
          "access-control-request-method": "POST",
          "access-control-request-headers": "content-type,authorization",
        },
      });

      assert.equal(response.statusCode, 204);
      assert.equal(
        response.headers["access-control-allow-origin"],
        "http://localhost:3000",
      );
      assert.match(
        String(response.headers["access-control-allow-headers"]),
        /authorization/i,
      );
    } finally {
      await app.close();
    }
  });

  it("does not allow a disallowed origin", async () => {
    const app = await buildApp({ logger: false, config });

    try {
      const response = await app.inject({
        method: "OPTIONS",
        url: "/api/v1/credit-cards-debts",
        headers: {
          origin: "http://evil.example",
          "access-control-request-method": "POST",
        },
      });

      assert.equal(
        response.headers["access-control-allow-origin"],
        undefined,
      );
    } finally {
      await app.close();
    }
  });
});
