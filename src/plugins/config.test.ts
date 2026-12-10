import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadConfig } from "./config.js";

describe("config", () => {
  const base = {
    DATABASE_URL: "postgres://localhost:5432/test",
    API_KEY: "test-api-key-0123456789",
  };

  it("applies defaults for optional values", () => {
    const config = loadConfig(base);

    assert.equal(config.PORT, 3000);
    assert.equal(config.HOST, "0.0.0.0");
    assert.equal(config.LOG_LEVEL, "info");
    assert.equal(
      config.CORS_ORIGIN,
      "http://localhost:3000,http://127.0.0.1:3000",
    );
  });

  it("coerces numeric environment values", () => {
    const config = loadConfig({
      ...base,
      PORT: 8080,
    });

    assert.equal(config.PORT, 8080);
  });

  it("rejects a missing DATABASE_URL", () => {
    assert.throws(() => loadConfig({ ...base, DATABASE_URL: "" }));
  });

  it("rejects an empty API_KEY", () => {
    assert.throws(() => loadConfig({ ...base, API_KEY: "" }));
  });
});
