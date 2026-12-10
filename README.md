# fincalc-backend

Fastify + TypeScript API backed by PostgreSQL (Drizzle ORM).

## Setup

```bash
cp .env.example .env   # already present locally
docker compose up -d
npm install
npm run db:migrate     # no-op until the first table exists
npm run dev
```

The API listens on `PORT` (default `3000`). `GET /health` reports database connectivity.

## Credit card debts

`POST /api/v1/credit-cards-debts` stores a single credit card debt. It requires
the `API_KEY` from your environment as a bearer token. Amounts are accepted as
decimals and stored as integer cents; `apr` is a percentage (e.g. `24.99`).
`currency` defaults to `BRL`. `creditLimit`, `apr`, `minimumPayment`, and
`dueDate` are optional; when omitted they are stored and returned as `null`.

```bash
curl -X POST http://localhost:3000/api/v1/credit-cards-debts \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Visa Platinum",
    "issuer": "Banco Teste",
    "currentBalance": 1234.56,
    "creditLimit": 5000,
    "apr": 24.99,
    "minimumPayment": 100,
    "dueDate": "2026-12-20"
  }'
```

Responses: `201` with the created record, `400` for invalid payloads, and `401`
for a missing or incorrect token.

## Investments

`POST /api/v1/investments` stores a single investment. It requires the `API_KEY`
from your environment as a bearer token. `amountInvested` is accepted as a
decimal and stored as integer cents; `interestRate` is a percentage (e.g. `0.85`)
and `interestRatePeriod` is either `monthly` or `yearly`. `currency` defaults to
`BRL`.

```bash
curl -X POST http://localhost:3000/api/v1/investments \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Tesouro Selic 2029",
    "type": "fixed income",
    "amountInvested": 1234.56,
    "interestRate": 0.85,
    "interestRatePeriod": "monthly"
  }'
```

Responses: `201` with the created record, `400` for invalid payloads, and `401`
for a missing or incorrect token.

## Scripts

| Command | Action |
| --- | --- |
| `npm run dev` | Run with live reload |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled server |
| `npm run typecheck` | Type-check only |
| `npm test` | Run unit tests (`node:test`) |
| `npm run test:watch` | Tests in watch mode |
| `npm run db:generate` | Generate SQL migrations from `src/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Open Drizzle Studio |

## Layout

```
src/
  app.ts                buildApp(): plugins + routes
  server.ts             listen + graceful shutdown
  plugins/config.ts     env-schema validation, decorates fastify.config
  plugins/db.ts         @fastify/postgres pool + Drizzle, health check
  db/schema.ts          Drizzle table definitions
  plugins/auth.ts       bearer-token preHandler
  routes/health.ts      GET /health
  routes/credit-cards-debts.ts  POST /api/v1/credit-cards-debts
  routes/investments.ts         POST /api/v1/investments
```

## Notes

- `DATABASE_URL` and `API_KEY` are required; every other setting has a default.
- `API_KEY` must be at least 16 characters and is sent as
  `Authorization: Bearer <key>`.
- `CORS_ORIGIN` is a comma-separated list of browser origins allowed to call
  the API (default `http://localhost:3000,http://127.0.0.1:3000`). Use `*` to
  allow any origin. Browser clients must send the bearer token; a key inlined
  into a frontend bundle is visible to users and is not secret protection.
- Migrations are generated into `drizzle/` and committed. Apply them with
  `db:migrate` (script/CI), never at process boot.
- Change `POSTGRES_PORT` if `5432` is already taken on your machine.
