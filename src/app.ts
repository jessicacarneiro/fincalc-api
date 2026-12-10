import cors from "@fastify/cors";
import Fastify, { type FastifyServerOptions } from "fastify";
import authPlugin from "./plugins/auth.js";
import configPlugin, { type Config } from "./plugins/config.js";
import databasePlugin from "./plugins/db.js";
import creditCardsDebtsRoutes from "./routes/credit-cards-debts.js";
import healthRoutes from "./routes/health.js";
import investmentsRoutes from "./routes/investments.js";

export interface BuildAppOptions {
  logger?: FastifyServerOptions["logger"];
  config?: Partial<Config>;
}

export async function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: options.logger ?? {
      redact: ["req.headers.authorization", "*.password", "*.secret", "*.token"],
    },
    ajv: { customOptions: { removeAdditional: false } },
  });

  await app.register(configPlugin, { overrides: options.config });
  app.log.level = app.config.LOG_LEVEL;

  const allowedOrigins = app.config.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  await app.register(cors, {
    origin: allowedOrigins.includes("*") ? true : allowedOrigins,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  await app.register(authPlugin, { apiKey: app.config.API_KEY });
  await app.register(databasePlugin);
  await app.register(healthRoutes, { prefix: "/health" });
  await app.register(creditCardsDebtsRoutes, {
    prefix: "/api/v1/credit-cards-debts",
  });
  await app.register(investmentsRoutes, {
    prefix: "/api/v1/investments",
  });

  return app;
}
