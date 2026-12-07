import { Type, type Static } from "@sinclair/typebox";
import type { FastifyPluginAsync } from "fastify";
import { investments, type Investment } from "../db/schema.js";

const MAX_MONEY = 21_474_836.47;
const MAX_RATE_PERCENT = 1_000;
const DEFAULT_CURRENCY = "BRL";

const createInvestmentBody = Type.Object(
  {
    name: Type.String({
      minLength: 1,
      maxLength: 120,
      description: "Display name of the investment.",
    }),
    type: Type.String({
      minLength: 1,
      maxLength: 80,
      description: 'Investment type, e.g. "stocks", "fixed income", "crypto".',
    }),
    currency: Type.Optional(
      Type.String({
        pattern: "^[A-Za-z]{3}$",
        default: DEFAULT_CURRENCY,
        description: "ISO-4217 currency code. Defaults to BRL.",
      }),
    ),
    amountInvested: Type.Number({
      minimum: 0,
      maximum: MAX_MONEY,
      description: "Amount invested in the investment currency.",
    }),
    interestRate: Type.Number({
      minimum: 0,
      maximum: MAX_RATE_PERCENT,
      description: "Interest rate percentage, e.g. 0.85 for 0.85%.",
    }),
    interestRatePeriod: Type.Union(
      [Type.Literal("monthly"), Type.Literal("yearly")],
      {
        description:
          "Whether interestRate is a monthly or yearly rate.",
      },
    ),
  },
  { additionalProperties: false },
);

const investmentResponse = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    type: Type.String(),
    currency: Type.String(),
    amountInvested: Type.Number(),
    interestRate: Type.Number(),
    interestRatePeriod: Type.Union([
      Type.Literal("monthly"),
      Type.Literal("yearly"),
    ]),
    createdAt: Type.String(),
    updatedAt: Type.String(),
  },
  { additionalProperties: false },
);

type CreateInvestmentBody = Static<typeof createInvestmentBody>;

const toCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100);

const toBasisPoints = (value: number) =>
  Math.round((value + Number.EPSILON) * 100);

const toResponse = (investment: Investment) => ({
  id: investment.id,
  name: investment.name,
  type: investment.type,
  currency: investment.currency,
  amountInvested: investment.amountInvestedCents / 100,
  interestRate: investment.interestRateBps / 100,
  interestRatePeriod: investment.interestRatePeriod,
  createdAt: investment.createdAt.toISOString(),
  updatedAt: investment.updatedAt.toISOString(),
});

const investmentsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: CreateInvestmentBody }>(
    "/",
    {
      preHandler: [fastify.authenticate],
      schema: {
        body: createInvestmentBody,
        response: {
          201: investmentResponse,
        },
      },
    },
    async (request, reply) => {
      const body = request.body;

      const [created] = await fastify.db
        .insert(investments)
        .values({
          name: body.name,
          type: body.type,
          currency: (body.currency ?? DEFAULT_CURRENCY).toUpperCase(),
          amountInvestedCents: toCents(body.amountInvested),
          interestRateBps: toBasisPoints(body.interestRate),
          interestRatePeriod: body.interestRatePeriod,
        })
        .returning();

      reply.code(201);
      return toResponse(created);
    },
  );
};

export default investmentsRoutes;
