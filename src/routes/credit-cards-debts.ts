import { Type, type Static } from "@sinclair/typebox";
import type { FastifyPluginAsync } from "fastify";
import { creditCardDebts, type CreditCardDebt } from "../db/schema.js";

const MAX_MONEY = 21_474_836.47;
const MAX_APR_PERCENT = 1_000;
const DEFAULT_CURRENCY = "BRL";

const createCreditCardDebtBody = Type.Object(
  {
    name: Type.String({
      minLength: 1,
      maxLength: 120,
      description: "Display name of the card.",
    }),
    issuer: Type.String({
      minLength: 1,
      maxLength: 120,
      description: "Bank or institution that issued the card.",
    }),
    currency: Type.Optional(
      Type.String({
        pattern: "^[A-Za-z]{3}$",
        default: DEFAULT_CURRENCY,
        description: "ISO-4217 currency code. Defaults to BRL.",
      }),
    ),
    currentBalance: Type.Number({
      minimum: 0,
      maximum: MAX_MONEY,
      description: "Outstanding balance in the card currency.",
    }),
    creditLimit: Type.Number({
      minimum: 0,
      maximum: MAX_MONEY,
      description: "Card credit limit in the card currency.",
    }),
    apr: Type.Number({
      minimum: 0,
      maximum: MAX_APR_PERCENT,
      description: "Annual percentage rate, e.g. 24.99 for 24.99%.",
    }),
    minimumPayment: Type.Number({
      minimum: 0,
      maximum: MAX_MONEY,
      description: "Minimum payment due in the card currency.",
    }),
    dueDate: Type.String({
      format: "date",
      description: "Next payment due date in YYYY-MM-DD format.",
    }),
  },
  { additionalProperties: false },
);

const creditCardDebtResponse = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    issuer: Type.String(),
    currency: Type.String(),
    currentBalance: Type.Number(),
    creditLimit: Type.Number(),
    apr: Type.Number(),
    minimumPayment: Type.Number(),
    dueDate: Type.String(),
    createdAt: Type.String(),
    updatedAt: Type.String(),
  },
  { additionalProperties: false },
);

type CreateCreditCardDebtBody = Static<typeof createCreditCardDebtBody>;

const toCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100);

const toBasisPoints = (value: number) =>
  Math.round((value + Number.EPSILON) * 100);

const toResponse = (debt: CreditCardDebt) => ({
  id: debt.id,
  name: debt.name,
  issuer: debt.issuer,
  currency: debt.currency,
  currentBalance: debt.currentBalanceCents / 100,
  creditLimit: debt.creditLimitCents / 100,
  apr: debt.aprBps / 100,
  minimumPayment: debt.minimumPaymentCents / 100,
  dueDate: debt.dueDate,
  createdAt: debt.createdAt.toISOString(),
  updatedAt: debt.updatedAt.toISOString(),
});

const creditCardsDebtsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: CreateCreditCardDebtBody }>(
    "/",
    {
      preHandler: [fastify.authenticate],
      schema: {
        body: createCreditCardDebtBody,
        response: {
          201: creditCardDebtResponse,
        },
      },
    },
    async (request, reply) => {
      const body = request.body;

      const [created] = await fastify.db
        .insert(creditCardDebts)
        .values({
          name: body.name,
          issuer: body.issuer,
          currency: (body.currency ?? DEFAULT_CURRENCY).toUpperCase(),
          currentBalanceCents: toCents(body.currentBalance),
          creditLimitCents: toCents(body.creditLimit),
          aprBps: toBasisPoints(body.apr),
          minimumPaymentCents: toCents(body.minimumPayment),
          dueDate: body.dueDate,
        })
        .returning();

      reply.code(201);
      return toResponse(created);
    },
  );
};

export default creditCardsDebtsRoutes;
