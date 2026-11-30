import { z } from "zod";

const serverSchema = z.object({
  SESSION_SECRET: z.string().min(16),
  ENCRYPTION_KEY: z.string().min(32),
  TRELLO_API_KEY: z.string().min(1),
  TRELLO_API_SECRET: z.string().min(1),
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_PATH: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse({
    SESSION_SECRET: process.env.SESSION_SECRET,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
    TRELLO_API_KEY: process.env.TRELLO_API_KEY,
    TRELLO_API_SECRET: process.env.TRELLO_API_SECRET,
    APP_URL: process.env.APP_URL ?? "http://localhost:3000",
    DATABASE_PATH: process.env.DATABASE_PATH,
  });
  if (!parsed.success) {
    throw new Error(
      `Missing or invalid environment variables: ${parsed.error.issues
        .map((i) => i.path.join("."))
        .join(", ")}`,
    );
  }
  cached = parsed.data;
  return cached;
}

export function getServerEnvOptional(): Partial<ServerEnv> {
  return {
    SESSION_SECRET: process.env.SESSION_SECRET,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
    TRELLO_API_KEY: process.env.TRELLO_API_KEY,
    TRELLO_API_SECRET: process.env.TRELLO_API_SECRET,
    APP_URL: process.env.APP_URL ?? "http://localhost:3000",
    DATABASE_PATH: process.env.DATABASE_PATH,
  };
}