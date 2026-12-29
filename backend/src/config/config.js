import { z } from 'zod';

const schema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().default(3000),
    APP_ORIGIN: z.url(),
    MONGODB_URI: z.string().min(1),
    JWT_SECRET: z.string().min(32),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error", "silent"]).default("info"),
    REDIS_URL: z.string().min(1),
});

const result = schema.safeParse(process.env);

if(!result.success) {
    console.error("Invalid environment variables: ");

    for(const issue of result.error.issues) {
        console.error(`- ${issue.path.join('.')} : ${issue.message}`);
    }

    process.exit(1);
}

const env = result.data;

export const config = {
    primary: {
        env: env.NODE_ENV,
        isProduction: env.NODE_ENV === 'production',
    },
    server: {
        port: env.PORT,
        appOrigin: env.APP_ORIGIN,
    },
    database: {
        uri: env.MONGODB_URI,
    },
    auth: {
        jwtSecret: env.JWT_SECRET,
        accessTokenMinutes: 10,
        sessionDays: 7,
    },
    logging: {
        level: env.LOG_LEVEL,
    },
    redis: {
        url: env.REDIS_URL,
    },
};