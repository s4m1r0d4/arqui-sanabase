import "dotenv/config";

const jwtSecret = process.env.JWT_SECRET ?? "";

if (jwtSecret.length < 32) {
  throw new Error("JWT_SECRET debe tener al menos 32 caracteres");
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  mongoUri: process.env.MONGO_URI ?? "mongodb://localhost:27017/sanabase",
  jwtSecret,
  cookieSecure: process.env.COOKIE_SECURE === "true",
};
