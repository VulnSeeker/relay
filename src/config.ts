import { z } from "zod";
const Env = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  OPENAI_API_KEY: z.string().min(10),
  LLM_MODEL: z.string().default("gpt-4o-mini"),
  CONFIDENCE_THRESHOLD: z.coerce.number().default(0.85),
  JWT_SECRET: z.string().min(16),
  PORT: z.coerce.number().default(4000),
});
export const config = Env.parse(process.env);
