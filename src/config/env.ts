import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

// Load environment variables from .env file
dotenv.config({ path: path.join(process.cwd(), ".env") });

const envSchema = z.object({
  PORT: z.string().transform(Number).default(5000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid connection URL"),
  JWT_ACCESS_SECRET: z.string().min(8, "Access token secret must be at least 8 characters long"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_SECRET: z.string().min(8, "Refresh token secret must be at least 8 characters long"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  
  ALPHA_SMS_API_URL: z.string().url().default("https://api.sms.net.bd/sendsms"),
  ALPHA_SMS_API_KEY: z.string().optional().default(""),
  ALPHA_SMS_SENDER_ID: z.string().optional().default(""),
  
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.string().transform(Number).optional().default(2525),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  SMTP_FROM: z.string().email().optional().default("noreply@cdmplatform.com"),
  
  ADMIN_EMAIL: z.string().email().default("admin@cotur.com"),
  ADMIN_PASSWORD: z.string().min(6).default("adminpassword123"),
  ADMIN_PHONE: z.string().default("01700000000"),
  ADMIN_FULL_NAME: z.string().default("System Administrator"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("❌ Environment configuration validation failed:");
  console.error(JSON.stringify(parsedEnv.error.format(), null, 2));
  process.exit(1);
}

export const env = parsedEnv.data;
