import type { FastifyPluginAsync } from "fastify";

const healthResponse = {
  type: "object",
  required: ["status", "db"],
  properties: {
    status: { type: "string" },
    db: { type: "string" },
  },
  additionalProperties: false,
} as const;

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get(
    "/",
    {
      schema: {
        response: {
          200: healthResponse,
          503: healthResponse,
        },
      },
    },
    async (_request, reply) => {
      const dbUp = await fastify.checkDatabaseHealth();

      if (!dbUp) {
        reply.code(503);
        return { status: "error", db: "down" };
      }

      return { status: "ok", db: "up" };
    },
  );
};

export default healthRoutes;
