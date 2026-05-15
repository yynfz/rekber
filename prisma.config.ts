import { config as loadEnv } from "dotenv"
import { defineConfig } from "prisma/config"

loadEnv({ path: ".env" })
loadEnv({ path: ".env.local", override: false })

const datasourceUrl =
  process.env.DIRECT_URL ??
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/rekber_mufakat"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: datasourceUrl,
  },
})
