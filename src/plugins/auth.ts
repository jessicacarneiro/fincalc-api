import { timingSafeEqual } from "node:crypto";
import fp from "fastify-plugin";
import type { FastifyReply, FastifyRequest } from "fastify";

export interface AuthPluginOptions {
  /** API key required in the `Authorization: Bearer <key>` header. */
  apiKey: string;
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<FastifyReply | void>;
  }
}

const BEARER_PREFIX = "Bearer ";

/**
 * Static bearer-token authentication. Registers a `preHandler` hook that
 * compares the presented token against the configured API key in constant
 * time.
 */
export default fp<AuthPluginOptions>(
  async function authPlugin(fastify, options) {
    if (!options?.apiKey) {
      throw new Error("auth plugin requires an API key");
    }

    const expected = Buffer.from(options.apiKey);

    fastify.decorate("authenticate", async (request, reply) => {
      const header = request.headers.authorization;
      const token = header?.startsWith(BEARER_PREFIX)
        ? header.slice(BEARER_PREFIX.length).trim()
        : "";
      const presented = Buffer.from(token);

      const authorized =
        presented.length === expected.length &&
        timingSafeEqual(presented, expected);

      if (!authorized) {
        return reply
          .header("WWW-Authenticate", "Bearer")
          .code(401)
          .send({ error: "Unauthorized" });
      }
    });
  },
  {
    name: "auth",
  },
);
