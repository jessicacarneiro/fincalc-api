import assert from "node:assert/strict";
import { describe, it } from "node:test";
import Fastify, { type FastifyInstance } from "fastify";
import type {
  CreditCardDebt,
  NewCreditCardDebt,
} from "../db/schema.js";
import authPlugin from "../plugins/auth.js";
import creditCardsDebtsRoutes from "./credit-cards-debts.js";

const API_KEY = "test-api-key-0123456789";
const URL = "/api/v1/credit-cards-debts";

const validPayload = {
  name: "Visa Platinum",
  issuer: "Banco Teste",
  currentBalance: 1234.56,
  creditLimit: 5000,
  apr: 24.99,
  minimumPayment: 100,
  dueDate: "2026-12-20",
};

const storedRecord: CreditCardDebt = {
  id: "11111111-1111-4111-8111-111111111111",
  name: validPayload.name,
  issuer: validPayload.issuer,
  currency: "BRL",
  currentBalanceCents: 123456,
  creditLimitCents: 500000,
  aprBps: 2499,
  minimumPaymentCents: 10000,
  dueDate: validPayload.dueDate,
  createdAt: new Date("2026-12-07T12:00:00.000Z"),
  updatedAt: new Date("2026-12-07T12:00:00.000Z"),
};

function buildDebtApp() {
  const app = Fastify({
    logger: false,
    ajv: { customOptions: { removeAdditional: false } },
  });
  let captured: NewCreditCardDebt | undefined;

  app.decorate("db", {
    insert: () => ({
      values: (values: NewCreditCardDebt) => ({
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
      await app.register(creditCardsDebtsRoutes, {
        prefix: URL,
      });
      await app.ready();
      return app;
    },
  };
}

describe(`POST ${URL}`, () => {
  it("accepts decimal values and persists them as cents", async () => {
    const { ready, getCaptured } = buildDebtApp();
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
        issuer: validPayload.issuer,
        currency: "BRL",
        currentBalance: 1234.56,
        creditLimit: 5000,
        apr: 24.99,
        minimumPayment: 100,
        dueDate: validPayload.dueDate,
        createdAt: storedRecord.createdAt.toISOString(),
        updatedAt: storedRecord.updatedAt.toISOString(),
      });

      assert.deepEqual(getCaptured(), {
        name: validPayload.name,
        issuer: validPayload.issuer,
        currency: "BRL",
        currentBalanceCents: 123456,
        creditLimitCents: 500000,
        aprBps: 2499,
        minimumPaymentCents: 10000,
        dueDate: validPayload.dueDate,
      });
    } finally {
      await app.close();
    }
  });

  it("normalises an explicit currency code to uppercase", async () => {
    const { ready, getCaptured } = buildDebtApp();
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

  it("accepts a payload without the optional fields", async () => {
    const { ready, getCaptured } = buildDebtApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        headers: { authorization: `Bearer ${API_KEY}` },
        payload: {
          name: "Visa Platinum",
          issuer: "Banco Teste",
          currentBalance: 10,
        },
      });

      assert.equal(response.statusCode, 201);
      assert.deepEqual(response.json(), {
        id: storedRecord.id,
        name: "Visa Platinum",
        issuer: "Banco Teste",
        currency: "BRL",
        currentBalance: 10,
        creditLimit: null,
        apr: null,
        minimumPayment: null,
        dueDate: null,
        createdAt: storedRecord.createdAt.toISOString(),
        updatedAt: storedRecord.updatedAt.toISOString(),
      });

      assert.deepEqual(getCaptured(), {
        name: "Visa Platinum",
        issuer: "Banco Teste",
        currency: "BRL",
        currentBalanceCents: 1000,
        creditLimitCents: null,
        aprBps: null,
        minimumPaymentCents: null,
        dueDate: null,
      });
    } finally {
      await app.close();
    }
  });

  it("rejects an invalid payload with 400", async () => {
    const { ready } = buildDebtApp();
    const app = await ready();

    try {
      const response = await app.inject({
        method: "POST",
        url: URL,
        headers: { authorization: `Bearer ${API_KEY}` },
        payload: { ...validPayload, apr: -1 },
      });

      assert.equal(response.statusCode, 400);
    } finally {
      await app.close();
    }
  });

  it("rejects unknown properties with 400", async () => {
    const { ready } = buildDebtApp();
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
    const { ready } = buildDebtApp();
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
