import process from "node:process";

export default () => ({
  nodeEnv: process.env.NODE_ENV ?? "development",
  app: {
    port: Number(process.env.PORT ?? 4000)
  },
  database: {
    url: process.env.DATABASE_URL ?? ""
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET ?? "change-me",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "2h"
  }
});
