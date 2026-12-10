import envSchema from "env-schema";
import fp from "fastify-plugin";
import { Type, type Static } from "@sinclair/typebox";

const schema = Type.Object({
  PORT: Type.Integer({ default: 3000, minimum: 1, maximum: 65535 }),
  HOST: Type.String({ default: "0.0.0.0" }),
  DATABASE_URL: Type.String({ minLength: 1 }),
  API_KEY: Type.String({ minLength: 16 }),
  CORS_ORIGIN: Type.String({
    default: "http://localhost:3000,http://127.0.0.1:3000",
    description: "Comma-separated list of allowed browser origins, or *.",
  }),
  LOG_LEVEL: Type.Union(
    [
      Type.Literal("trace"),
      Type.Literal("debug"),
      Type.Literal("info"),
      Type.Literal("warn"),
      Type.Literal("error"),
      Type.Literal("fatal"),
    ],
    { default: "info" },
  ),
});

export type Config = Static<typeof schema>;

export interface ConfigPluginOptions {
  overrides?: Partial<Config>;
}

declare module "fastify" {
  interface FastifyInstance {
    config: Config;
  }
}

/**
 * Loads and validates configuration from the environment (and `.env`).
 * Explicit overrides win over environment values, which is handy in tests.
 */
export function loadConfig(overrides: Partial<Config> = {}): Config {
  return envSchema<Config>({
    schema,
    dotenv: true,
    data: overrides,
  });
}

export default fp<ConfigPluginOptions>(
  async function configPlugin(fastify, options) {
    fastify.decorate("config", loadConfig(options?.overrides));
  },
  {
    name: "config",
  },
);
