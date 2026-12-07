import assert from "node:assert/strict";
import { describe, it } from "node:test";
import Fastify, { type FastifyInstance } from "fastify";
import type { Investment, NewInvestment } from "../db/schema.js";
import authPlugin from "../plugins/auth.js";
import investmentsRoutes from "./investments.js";

const API_KEY = "test-api-key-0123456789";
const URL = "/api/v1/investments";

const validPayload = {
  name: "Tesouro Selic 2029",
  type: "fixed income",
  amountInvested: 1234.56,
  interestRate: 0.85,
  interestRatePeriod: "monthly",
};

const storedRecord: Investment = {
  id: "22222222-2222-4222-8222-222222222222",
  name: validPayload.name,
  type: validPayload.type,
  currency: "BRL",
  amountInvestedCents: 123456,
  interestRateBps: 85,
  interestRatePeriod: "monthly",
  createdAt: new Date("2026-12-07T12:00:00.000Z"),
  updatedAt: new Date("2026-12-07T12:00:00.000Z"),
};

function buildInvestmentApp() {
  const app = Fastify({
    logger: false,
    ajv: { customOptions: { removeAdditional: false } },
  });
  let captured: NewInvestment | undefined;

  app.decorate("db", {
    insert: () => ({
      values: (values: NewInvestment) => ({
        returning: async () => {
          captured = values;
          return [{ ...storedRecord, ...values }];
        },
      }),
    }),
  } as unknown as FastifyInstance["db"]);

  return {
    app,
    getCaptured: () => captured,
    ready: async () => {
      await app.register(authPlugin, { apiKey: API_KEY });
      await app.register(investmentsRoutes, {
        prefix: URL,
      });
      await app.ready();
      return app;
    },
  };
}

describe(`POST ${URL}`, () => {
  it("accepts decimal values and persists them as cents and basis points", async () => {
    const { ready, getCaptured } = buildInvestmentApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        headers: { authorization: `Bearer ${API_KEY}` },
        payload: validPayload,
      });

      assert.equal(response.statusCode, 201);
      assert.deepEqual(response.json(), {
        id: storedRecord.id,
        name: validPayload.name,
        type: validPayload.type,
        currency: "BRL",
        amountInvested: 1234.56,
        interestRate: 0.85,
        interestRatePeriod: "monthly",
        createdAt: storedRecord.createdAt.toISOString(),
        updatedAt: storedRecord.updatedAt.toISOString(),
      });

      assert.deepEqual(getCaptured(), {
        name: validPayload.name,
        type: validPayload.type,
        currency: "BRL",
        amountInvestedCents: 123456,
        interestRateBps: 85,
        interestRatePeriod: "monthly",
      });
    } finally {
      await app.close();
    }
  });

  it("accepts a yearly interest rate", async () => {
    const { ready, getCaptured } = buildInvestmentApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        headers: { authorization: `Bearer ${API_KEY}` },
        payload: { ...validPayload, interestRatePeriod: "yearly" },
      });

      assert.equal(response.statusCode, 201);
      assert.equal(response.json().interestRatePeriod, "yearly");
      assert.equal(getCaptured()?.interestRatePeriod, "yearly");
    } finally {
      await app.close();
    }
  });

  it("normalises an explicit currency code to uppercase", async () => {
    const { ready, getCaptured } = buildInvestmentApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        headers: { authorization: `Bearer ${API_KEY}` },
        payload: { ...validPayload, currency: "usd" },
      });

      assert.equal(response.statusCode, 201);
      assert.equal(response.json().currency, "USD");
      assert.equal(getCaptured()?.currency, "USD");
    } finally {
      await app.close();
    }
  });

  it("rejects an unknown interest rate period with 400", async () => {
    const { ready } = buildInvestmentApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        headers: { authorization: `Bearer ${API_KEY}` },
        payload: { ...validPayload, interestRatePeriod: "weekly" },
      });

      assert.equal(response.statusCode, 400);
    } finally {
      await app.close();
    }
  });

  it("rejects a negative amount with 400", async () => {
    const { ready } = buildInvestmentApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        headers: { authorization: `Bearer ${API_KEY}` },
        payload: { ...validPayload, amountInvested: -1 },
      });

      assert.equal(response.statusCode, 400);
    } finally {
      await app.close();
    }
  });

  it("rejects unknown properties with 400", async () => {
    const { ready } = buildInvestmentApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        headers: { authorization: `Bearer ${API_KEY}` },
        payload: { ...validPayload, userId: "nope" },
      });

      assert.equal(response.statusCode, 400);
    } finally {
      await app.close();
    }
  });

  it("rejects unauthenticated requests with 401", async () => {
    const { ready } = buildInvestmentApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        payload: validPayload,
      });

      assert.equal(response.statusCode, 401);
    } finally {
      await app.close();
    }
  });
});
