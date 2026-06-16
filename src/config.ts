import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  KAPSO_API_KEY: z.string().min(1, "KAPSO_API_KEY is required"),
  KAPSO_PHONE_NUMBER_ID: z.string().min(1, "KAPSO_PHONE_NUMBER_ID is required"),
  KAPSO_WEBHOOK_SECRET: z.string().optional()
});

export const config = envSchema.parse(process.env);
