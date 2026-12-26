import "server-only";

import z from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().optional(),

  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),

  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),

  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().default("openrouter/free"),

  LLM_PROVIDER: z.enum(["mock", "gemini", "openrouter"]).default("mock"),

  SEARCH_PROVIDER: z.enum(["mock", "tavily"]).default("mock"),
  TAVILY_API_KEY: z.string().optional(),

  SEARCH_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(60000)
    .default(15000),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(process.env);

  if (!parsed.success) {
    throw new Error(
      `Invalid server environment variables: ${JSON.stringify(
        parsed.error.format(),
        null,
        2,
      )}`,
    );
  }

  cachedEnv = parsed.data;

  return cachedEnv;
}

// Backward-compatible environment export.
export const env = new Proxy({} as ServerEnv, {
  get(_target, property: keyof ServerEnv) {
    return getServerEnv()[property];
  },
});
