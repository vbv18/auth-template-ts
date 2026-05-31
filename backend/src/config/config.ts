import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
    PORT: z.coerce.number().default(3000),
    DB_CONNECTION_STRING: z.string(),
    SALT_ROUNDS: z.coerce.number(),
    ACCESS_TOKEN_SECRET: z.string(),
    REFRESH_TOKEN_SECRET: z.string(),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    ALLOWED_ORIGIN: z.string().default("http://localhost:5173"),
    REFRESH_TOKEN_TTL: z.string().regex(/^\d+[d]$/),
    ACCESS_TOKEN_TTL: z.string().regex(/^\d+[mhd]$/),
    MAX_SESSIONS_PER_USER: z.coerce.number().default(4)
});

const parsedENV = envSchema.safeParse(process.env);

if (!parsedENV.success) {
    console.error("Invalid environment variables:", parsedENV.error.format());
    process.exit(1);
}

export const ENV = parsedENV.data;